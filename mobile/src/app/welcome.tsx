import { Link, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Wordmark } from '@/components/wordmark';
import { useTexts } from '@/i18n/language-context';
import { colors, cornerRadius, minimumTouchSize, panelShadow, spacing, textStyles } from '@/theme';

/** The first page: study on your own, or go on to the school app as it always was. */
export default function WelcomeScreen() {
  const texts = useTexts();

  return (
    <Screen>
      <View accessible accessibilityRole="header" accessibilityLabel="Telmi">
        <Wordmark size="large" mood="wave" />
      </View>
      <Text style={styles.title}>{texts.welcome.title}</Text>

      <View style={styles.choice}>
        <Text accessibilityRole="header" style={styles.choiceTitle}>
          {texts.welcome.ownTitle}
        </Text>
        <Text style={styles.choiceBody}>{texts.welcome.ownBody}</Text>
        <Button
          label={texts.welcome.ownAction}
          onPress={() => router.push({ pathname: '/sign-up', params: { role: 'learner' } })}
        />
      </View>

      <View style={styles.choice}>
        <Text accessibilityRole="header" style={styles.choiceTitle}>
          {texts.welcome.schoolTitle}
        </Text>
        <Text style={styles.choiceBody}>{texts.welcome.schoolBody}</Text>
        <Button
          label={texts.welcome.schoolAction}
          variant="secondary"
          onPress={() => router.push('/sign-up')}
        />
      </View>

      <Link href="/sign-in" style={styles.link}>
        {texts.welcome.toSignIn}
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...textStyles.title,
    color: colors.text,
    marginTop: spacing.medium,
    marginBottom: spacing.medium,
  },
  choice: {
    backgroundColor: colors.panel,
    boxShadow: panelShadow,
    borderRadius: cornerRadius,
    padding: spacing.medium,
    marginBottom: spacing.medium,
    gap: spacing.small,
  },
  choiceTitle: {
    ...textStyles.section,
    color: colors.text,
  },
  choiceBody: {
    ...textStyles.body,
    color: colors.mutedText,
  },
  link: {
    ...textStyles.body,
    color: colors.link,
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: spacing.small,
    paddingVertical: (minimumTouchSize - 20) / 2,
  },
});
