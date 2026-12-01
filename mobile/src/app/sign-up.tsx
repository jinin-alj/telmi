import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { UserRole } from '@/api/types';
import { useAuth } from '@/auth/auth-context';
import {
  normalizeUsername,
  validateDisplayName,
  validatePassword,
  validateUsername,
} from '@/auth/validation';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { ErrorMessage } from '@/components/error-message';
import { RolePicker } from '@/components/role-picker';
import { Screen } from '@/components/screen';
import { SlowRequestNotice } from '@/components/slow-request-notice';
import { TextField } from '@/components/text-field';
import { Wordmark } from '@/components/wordmark';
import type { Texts } from '@/i18n/en';
import { errorText } from '@/i18n/error-text';
import { useTexts } from '@/i18n/language-context';
import { colors, minimumTouchSize, spacing, textStyles } from '@/theme';

type FieldErrors = {
  username: string | null;
  displayName: string | null;
  password: string | null;
  adult: string | null;
};

const NO_ERRORS: FieldErrors = { username: null, displayName: null, password: null, adult: null };

/** Who will use the nickname; teachers see their own name, so they need no hint. */
function nicknameHint(role: UserRole, texts: Texts['signUp']): string | undefined {
  if (role === 'learner') {
    return texts.ownNicknameHint;
  }
  return role === 'student' ? texts.nicknameHint : undefined;
}

/** Sign-up for a school (student or teacher), or with ?role=learner for studying on your own. */
export default function SignUpScreen() {
  const { signUp } = useAuth();
  const texts = useTexts();
  const params = useLocalSearchParams<{ role?: string }>();
  const forSelf = params.role === 'learner';
  const [schoolRole, setSchoolRole] = useState<UserRole>('student');
  const role: UserRole = forSelf ? 'learner' : schoolRole;
  const [confirmedAdult, setConfirmedAdult] = useState(false);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>(NO_ERRORS);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const errors = {
      username: validateUsername(username, texts.validation),
      displayName: validateDisplayName(displayName, texts.validation),
      password: validatePassword(password, texts.validation),
      adult: forSelf && !confirmedAdult ? texts.signUp.adultMissing : null,
    };
    setFieldErrors(errors);
    setFormError(null);
    if (errors.username || errors.displayName || errors.password || errors.adult) {
      return;
    }

    setSubmitting(true);
    try {
      await signUp({
        username: normalizeUsername(username),
        display_name: displayName.trim(),
        password,
        role,
        confirmed_adult: forSelf ? confirmedAdult : undefined,
      });
    } catch (error) {
      setFormError(errorText(error, texts, texts.signUp.failed));
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <View style={styles.logo}>
        <Wordmark size="large" mood="wave" />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {forSelf ? texts.signUp.ownTitle : texts.signUp.title}
      </Text>
      <Text style={styles.subtitle}>
        {forSelf ? texts.signUp.ownSubtitle : texts.signUp.subtitle}
      </Text>

      {forSelf ? null : <RolePicker value={schoolRole} onChange={setSchoolRole} />}
      <TextField
        label={texts.signUp.username}
        hint={texts.signUp.usernameHint}
        error={fieldErrors.username}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
      />
      <TextField
        label={texts.signUp.nickname}
        hint={nicknameHint(role, texts.signUp)}
        error={fieldErrors.displayName}
        value={displayName}
        onChangeText={setDisplayName}
        autoComplete="off"
      />
      <TextField
        label={texts.signUp.password}
        hint={texts.signUp.passwordHint}
        error={fieldErrors.password}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={handleSubmit}
      />
      {forSelf ? (
        <Checkbox
          label={texts.signUp.adult}
          checked={confirmedAdult}
          onChange={setConfirmedAdult}
          error={fieldErrors.adult}
        />
      ) : null}

      <ErrorMessage message={formError} style={styles.formError} />

      <Button label={texts.signUp.submit} onPress={handleSubmit} loading={submitting} />
      <SlowRequestNotice waiting={submitting} />

      <Link href="/sign-in" style={styles.link}>
        {texts.signUp.toSignIn}
      </Link>
      <Link href="/welcome" style={styles.link}>
        {texts.signUp.toStart}
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: {
    marginBottom: spacing.medium,
  },
  title: {
    ...textStyles.title,
    color: colors.text,
  },
  subtitle: {
    ...textStyles.body,
    color: colors.mutedText,
    marginTop: spacing.small,
    marginBottom: spacing.large,
  },
  formError: {
    marginBottom: spacing.small,
  },
  link: {
    ...textStyles.body,
    color: colors.link,
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: spacing.medium,
    paddingVertical: (minimumTouchSize - 20) / 2,
  },
});
