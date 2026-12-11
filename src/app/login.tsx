import { Link, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthCard } from '@/components/auth/AuthCard';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { RecaptchaV3, type RecaptchaV3Handle } from '@/components/auth/RecaptchaV3';
import { NavIcon } from '@/components/nav/NavIcon';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { MailGlyph } from '@/components/ui/Glyph';
import { PasswordField } from '@/components/ui/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { RECAPTCHA_ACTIONS } from '@/config/recaptcha';
import { FIELD_LIMITS } from '@/constants/fieldLimits';
import { COMMON_MESSAGES, LOGIN_MESSAGES, VALIDATION_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/context/AuthContext';
import { AuthError } from '@/services/auth';
import { describeRecaptchaError, verifyHuman } from '@/services/recaptcha';
import { GatewayError, getErrorDisplay } from '@/services/gateway';
import { colors, space } from '@/theme';
import { isValidEmail } from '@/utils/validation';

type LoginErrors = {
  email?: string;
  password?: string;
};

type LoginValue = {
  email: string;
  password: string;
};

function validate({ email, password }: LoginValue): LoginErrors {
  const errors: LoginErrors = {};

  if (!email.trim()) errors.email = LOGIN_MESSAGES.EMAIL_REQUIRED;
  else if (!isValidEmail(email)) errors.email = VALIDATION_MESSAGES.EMAIL_INVALID;

  if (!password) errors.password = LOGIN_MESSAGES.PASSWORD_REQUIRED;

  return errors;
}

function describeSignInError(error: unknown): string {
  const captcha = describeRecaptchaError(error);
  if (captcha) return captcha;
  if (error instanceof AuthError) return error.message;
  if (error instanceof GatewayError) {
    if (error.kind === 'api') return getErrorDisplay(error).customDescription;
    if (error.kind === 'parsing') return COMMON_MESSAGES.PARSING_ERROR;
  }
  return COMMON_MESSAGES.NETWORK_ERROR;
}

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);

  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const recaptcha = useRef<RecaptchaV3Handle>(null);

  /** Drops a field's message as soon as it is edited, rather than on re-submit. */
  const clear = (field: keyof LoginErrors) =>
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));

  const submit = async () => {
    if (submitting) return;

    const found = validate({ email, password });
    setErrors(found);
    setFormError(null);
    if (Object.values(found).some(Boolean)) return;

    setSubmitting(true);
    try {
      await verifyHuman(recaptcha.current, RECAPTCHA_ACTIONS.LOGIN);
      await signIn({ email, password, remember });
      router.replace('/');
    } catch (error) {
      setFormError(describeSignInError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen>
      <AuthCard heading={LOGIN_MESSAGES.SCREEN_TITLE}>
        {formError ? <Alert tone="danger" title={LOGIN_MESSAGES.SIGN_IN_FAILED_TITLE} message={formError} /> : null}

        <TextField
          label={LOGIN_MESSAGES.EMAIL_LABEL}
          required
          leading={<MailGlyph color={colors.textMuted} size={18} />}
          error={errors.email}
          value={email}
          onChangeText={(next) => {
            setEmail(next);
            clear('email');
          }}
          placeholder={LOGIN_MESSAGES.EMAIL_PLACEHOLDER}
          inputMode="email"
          maxLength={FIELD_LIMITS.EMAIL}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          editable={!submitting}
        />

        <PasswordField
          label={LOGIN_MESSAGES.PASSWORD_LABEL}
          required
          leading={<NavIcon name="lock" color={colors.textMuted} size={18} />}
          error={errors.password}
          value={password}
          onChangeText={(next) => {
            setPassword(next);
            clear('password');
          }}
          maxLength={FIELD_LIMITS.PASSWORD}
          autoComplete="current-password"
          textContentType="password"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={submit}
          editable={!submitting}
        />

        <View style={styles.meta}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            // react-native-web no longer derives aria-checked from accessibilityState.
            aria-checked={remember}
            accessibilityLabel={LOGIN_MESSAGES.REMEMBER_ME}
            accessibilityHint={LOGIN_MESSAGES.REMEMBER_ME_HINT}
            onPress={() => setRemember((current) => !current)}
            style={({ pressed }) => [styles.remember, pressed ? styles.pressed : null]}
          >
            <Checkbox checked={remember} />
            <Text style={styles.rememberLabel}>{LOGIN_MESSAGES.REMEMBER_ME}</Text>
          </Pressable>

          <Link href="/forgot-password" style={styles.link}>
            {LOGIN_MESSAGES.FORGOT_PASSWORD_LINK}
          </Link>
        </View>

        <Button
          label={submitting ? LOGIN_MESSAGES.SUBMITTING : LOGIN_MESSAGES.SUBMIT}
          size="lg"
          fill
          onPress={submit}
          disabled={submitting}
        />

        <View style={styles.centred}>
          <Link href="/register" style={styles.link}>
            {LOGIN_MESSAGES.REGISTER_LINK}
          </Link>
        </View>

        <RecaptchaV3 ref={recaptcha} />
      </AuthCard>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  // Remember me and the reset link share a row; on a very narrow phone the link wraps under.
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    rowGap: space.sm,
    columnGap: space.lg,
  },
  remember: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pressed: { opacity: 0.7 },
  rememberLabel: { color: colors.textStrong, fontSize: 14 },
  link: { color: colors.textLink, fontSize: 14, fontWeight: '600' },
  centred: { alignItems: 'center' },
});
