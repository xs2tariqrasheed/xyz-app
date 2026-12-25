import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthCard } from '@/components/auth/AuthCard';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { RecaptchaV3, type RecaptchaV3Handle } from '@/components/auth/RecaptchaV3';
import { MailGlyph } from '@/components/ui/Glyph';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { RECAPTCHA_ACTIONS } from '@/config/recaptcha';
import { ACTION_CODES, GATEWAY_VIEW_NAME } from '@/constants/actionCodes';
import { FIELD_LIMITS } from '@/constants/fieldLimits';
import { FORGOT_PASSWORD_MESSAGES, VALIDATION_MESSAGES } from '@/constants/messages';
import { usePostData } from '@/hooks/usePostData';
import {
  assertPasswordRecoverySent,
  AuthError,
  normalizeLoginId,
  passwordRecoveryJData,
} from '@/services/auth';
import { getErrorDisplay } from '@/services/gateway';
import { describeRecaptchaError, verifyHuman } from '@/services/recaptcha';
import { colors } from '@/theme';
import { isValidEmail } from '@/utils/validation';

type RecoveryErrors = {
  loginName?: string;
};

function validate(loginName: string): RecoveryErrors {
  const errors: RecoveryErrors = {};

  if (!loginName.trim()) errors.loginName = FORGOT_PASSWORD_MESSAGES.LOGIN_NAME_REQUIRED;
  else if (!isValidEmail(loginName)) errors.loginName = VALIDATION_MESSAGES.EMAIL_INVALID;

  return errors;
}

function describeRecoveryError(error: unknown): string {
  if (error instanceof AuthError) return error.message;
  const captcha = describeRecaptchaError(error);
  if (captcha) return captcha;
  return getErrorDisplay(error).customDescription;
}

export default function ForgotPasswordScreen() {
  const recovery = usePostData();

  const [loginName, setLoginName] = useState('');

  const [errors, setErrors] = useState<RecoveryErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const recaptcha = useRef<RecaptchaV3Handle>(null);

  /** Drops a field's message as soon as it is edited, rather than on re-submit. */
  const clear = (field: keyof RecoveryErrors) =>
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));

  const submit = async () => {
    if (submitting) return;

    const found = validate(loginName);
    setErrors(found);
    setFormError(null);
    if (Object.values(found).some(Boolean)) return;

    setSubmitting(true);
    try {
      await verifyHuman(recaptcha.current, RECAPTCHA_ACTIONS.FORGOT_PASSWORD);
      const response = await recovery.mutateAsync(
        ACTION_CODES.PASSWORD_RECOVERY,
        GATEWAY_VIEW_NAME,
        passwordRecoveryJData(normalizeLoginId(loginName)),
      );
      assertPasswordRecoverySent(response);
      setSent(true);
    } catch (error) {
      setFormError(describeRecoveryError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const backLink = (
    <View style={styles.centred}>
      <Link href="/login" style={styles.link}>
        {FORGOT_PASSWORD_MESSAGES.BACK_TO_LOGIN}
      </Link>
    </View>
  );

  if (sent) {
    return (
      <AuthScreen>
        <AuthCard heading={FORGOT_PASSWORD_MESSAGES.SCREEN_TITLE}>
          <Alert
            tone="success"
            title={FORGOT_PASSWORD_MESSAGES.SUCCESS_TITLE}
            message={FORGOT_PASSWORD_MESSAGES.SUCCESS_MESSAGE}
          />
          {backLink}
        </AuthCard>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen>
      <AuthCard heading={FORGOT_PASSWORD_MESSAGES.SCREEN_TITLE}>
        {formError ? (
          <Alert
            tone="danger"
            title={FORGOT_PASSWORD_MESSAGES.REQUEST_FAILED_TITLE}
            message={formError}
          />
        ) : null}

        <TextField
          label={FORGOT_PASSWORD_MESSAGES.LOGIN_NAME_LABEL}
          required
          leading={<MailGlyph color={colors.textMuted} size={18} />}
          error={errors.loginName}
          value={loginName}
          onChangeText={(next) => {
            setLoginName(next);
            clear('loginName');
          }}
          placeholder={FORGOT_PASSWORD_MESSAGES.LOGIN_NAME_PLACEHOLDER}
          inputMode="email"
          maxLength={FIELD_LIMITS.EMAIL}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={submit}
          editable={!submitting}
        />

        <Button
          label={
            submitting ? FORGOT_PASSWORD_MESSAGES.SUBMITTING : FORGOT_PASSWORD_MESSAGES.SUBMIT
          }
          size="lg"
          fill
          onPress={submit}
          disabled={submitting}
        />

        {backLink}

        <RecaptchaV3 ref={recaptcha} />
      </AuthCard>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.textLink, fontSize: 14, fontWeight: '600' },
  centred: { alignItems: 'center' },
});
