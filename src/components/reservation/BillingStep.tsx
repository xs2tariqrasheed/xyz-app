import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import {
  BillingMethodSection,
  type BillingErrors,
  type BillingMethodId,
  type BillingMethodValue,
  needsAccount,
} from '@/components/reservation/BillingMethodSection';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { ACTION_CODES, GATEWAY_VIEW_NAME } from '@/constants/actionCodes';
import { RESERVATION_MESSAGES } from '@/constants/messages';
import { useFetchData } from '@/hooks/useFetchData';
import { usePostData } from '@/hooks/usePostData';
import {
  accountJData,
  accountMethods,
  ALL_BILLING_METHODS,
  assertAccountCheck,
  BillingError,
  REQUIREMENT_INDEXES,
  requirementListJData,
  type RequirementField,
  toAllowedMethods,
  toCardSpecific,
  toRequirementField,
} from '@/services/billing';
import type { GatewayResponse } from '@/services/gateway';
import { vipJData } from '@/services/registration';
import { colors, space } from '@/theme';

/**
 * Step 3 with the account's own rules (reverse-engineer-implemented/guide/16):
 *
 * - `RES.S.BILLING_METHOD` — which billing methods the account allows;
 * - `RES.S.IS_CREDIT_CARD_SPECIFIC_ACCOUNT` — whether the account takes cards only;
 * - `RES.S.ACCOUNT_REQUIREMENTS_LIST` (1–4) — the account's own fields;
 * - `PROF.S.IS_VALID_VIP` — when the VIP field is left.
 *
 * The account-keyed reads only mount once there is an account number, as the
 * fetch hook has no off switch. They are keyed on the account alone, not on the
 * method picked, so switching tiles neither refetches nor resets the rules.
 * Until every read has answered once the section shows a spinner instead of
 * guessing at the tiles; a read that fails shows an error with a retry. The
 * rules are reported up so the screen's Continue can validate against them.
 */

export type AccountRules = {
  allowedMethods: readonly BillingMethodId[];
  requirementFields: readonly RequirementField[];
  /** Server refusals to show on the account / VIP fields. */
  errors: BillingErrors;
  /** `false` until the account's reads have all answered. */
  ready: boolean;
};

export const DEFAULT_ACCOUNT_RULES: AccountRules = {
  allowedMethods: ALL_BILLING_METHODS,
  requirementFields: [],
  errors: {},
  ready: true,
};

/** Where the account's first load stands. */
type RulesStatus = 'loading' | 'failed' | 'ready';

export type BillingStepProps = {
  value: BillingMethodValue;
  onChange: (next: BillingMethodValue) => void;
  today: Date;
  authorising: boolean;
  errors: BillingErrors;
  onRules: (rules: AccountRules) => void;
  /** The screen is still filling in the account on file — show the spinner. */
  loading?: boolean;
};

export function BillingStep(props: BillingStepProps) {
  const account = props.value.accountNumber.trim();
  return account ? (
    <AccountBillingStep {...props} account={account} />
  ) : (
    <Billing {...props} rules={DEFAULT_ACCOUNT_RULES} status="ready" />
  );
}

/**
 * Reads a refusal as its error message, and a mapping as its value. An answer
 * that can't be read fails closed with the step's own refusal copy.
 */
function readAccount<T>(data: GatewayResponse | undefined, map: (response: GatewayResponse) => T): { value?: T; error?: string } {
  if (!data) return {};
  try {
    return { value: map(data) };
  } catch (error) {
    return { error: error instanceof BillingError ? error.message : RESERVATION_MESSAGES.ACCOUNT_REJECTED };
  }
}

function AccountBillingStep({ account, ...props }: BillingStepProps & { account: string }) {
  const method = useFetchData(ACTION_CODES.BILLING_METHOD, GATEWAY_VIEW_NAME, accountJData(account));
  const specific = useFetchData(ACTION_CODES.IS_CREDIT_CARD_SPECIFIC_ACCOUNT, GATEWAY_VIEW_NAME, accountJData(account));
  // Four fixed reads, one per possible requirement field.
  const req1 = useFetchData(ACTION_CODES.ACCOUNT_REQUIREMENTS_LIST, GATEWAY_VIEW_NAME, requirementListJData(account, 1));
  const req2 = useFetchData(ACTION_CODES.ACCOUNT_REQUIREMENTS_LIST, GATEWAY_VIEW_NAME, requirementListJData(account, 2));
  const req3 = useFetchData(ACTION_CODES.ACCOUNT_REQUIREMENTS_LIST, GATEWAY_VIEW_NAME, requirementListJData(account, 3));
  const req4 = useFetchData(ACTION_CODES.ACCOUNT_REQUIREMENTS_LIST, GATEWAY_VIEW_NAME, requirementListJData(account, 4));

  // First load only: a refresh keeps the last answer on screen, so it never
  // brings the spinner back.
  const reads = [method, specific, req1, req2, req3, req4];
  const status: RulesStatus = reads.some((read) => read.isLoading && !read.data)
    ? 'loading'
    : reads.some((read) => read.isError && !read.data)
      ? 'failed'
      : 'ready';
  const retry = () => {
    reads.forEach((read) => {
      if (read.isError && !read.data) void read.refetch();
    });
  };
  // The account's refusal only matters when the ride is billed to it.
  const accountBilled = needsAccount(props.value.method);

  const rules = useMemo<AccountRules>(() => {
    const allowed = readAccount(method.data, toAllowedMethods);
    const cardSpecific = readAccount(specific.data, toCardSpecific);
    const requirementFields = [req1.data, req2.data, req3.data, req4.data].flatMap((data, position) => {
      const field = readAccount(data, (response) => toRequirementField(REQUIREMENT_INDEXES[position], response));
      return field.value ? [field.value] : [];
    });
    const accountError = accountBilled ? (allowed.error ?? cardSpecific.error) : undefined;
    return {
      allowedMethods: accountMethods(allowed.value ?? ALL_BILLING_METHODS, cardSpecific.value ?? false),
      requirementFields,
      errors: accountError ? { account: accountError } : {},
      ready: status === 'ready',
    };
  }, [method.data, specific.data, req1.data, req2.data, req3.data, req4.data, accountBilled, status]);

  return <Billing {...props} rules={rules} status={status} onRetry={retry} />;
}

function Billing({
  value,
  onChange,
  today,
  authorising,
  errors,
  onRules,
  loading,
  rules,
  status,
  onRetry,
}: BillingStepProps & { rules: AccountRules; status: RulesStatus; onRetry?: () => void }) {
  const vipCheck = usePostData();
  const [vipError, setVipError] = useState<{ vip: string; message: string } | null>(null);

  const reported = useMemo<AccountRules>(
    () => ({
      ...rules,
      errors: {
        ...rules.errors,
        ...(vipError && vipError.vip === value.vipNumber ? { vip: vipError.message } : {}),
      },
    }),
    [rules, vipError, value.vipNumber],
  );

  const rulesKey = JSON.stringify(reported);
  useEffect(() => {
    onRules(JSON.parse(rulesKey) as AccountRules);
  }, [rulesKey, onRules]);

  const checkVip = () => {
    const vip = value.vipNumber.trim();
    const account = value.accountNumber.trim();
    if (!vip || !account) {
      setVipError(null);
      return;
    }
    vipCheck
      .mutateAsync(ACTION_CODES.IS_VALID_VIP, GATEWAY_VIEW_NAME, vipJData(account, vip))
      .then((response) => {
        assertAccountCheck(response, RESERVATION_MESSAGES.VIP_REJECTED);
        setVipError(null);
      })
      .catch((error: unknown) => {
        // Only a refusal is the customer's to fix; a failed call is checked again on Continue.
        setVipError(error instanceof BillingError ? { vip, message: error.message } : null);
      });
  };

  if (loading || status === 'loading') {
    return (
      <Field label={RESERVATION_MESSAGES.BILLING_METHOD_LABEL} required>
        <ActivityIndicator
          color={colors.primary[600]}
          accessibilityLabel={RESERVATION_MESSAGES.BILLING_LOADING}
          style={styles.loading}
        />
      </Field>
    );
  }

  if (status === 'failed') {
    return (
      <Field label={RESERVATION_MESSAGES.BILLING_METHOD_LABEL} required error={RESERVATION_MESSAGES.BILLING_RULES_FAILED}>
        {onRetry ? (
          <Button label={RESERVATION_MESSAGES.RETRY} variant="outline" onPress={onRetry} style={styles.retry} />
        ) : null}
      </Field>
    );
  }

  return (
    <BillingMethodSection
      value={value}
      onChange={onChange}
      today={today}
      allowedMethods={rules.allowedMethods}
      requirementFields={rules.requirementFields}
      onVipBlur={checkVip}
      authorising={authorising}
      errors={{ ...reported.errors, ...errors }}
    />
  );
}

const styles = StyleSheet.create({
  loading: { alignSelf: 'flex-start', paddingVertical: space.md },
  retry: { alignSelf: 'flex-start' },
});
