import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { startSession } from '@/api/study';
import { errorText } from '@/i18n/error-text';
import { useLanguage, useTexts } from '@/i18n/language-context';

/** Start a session on a unit and open it, one at a time; failures go to onError. */
export function useStartSession(onError: (message: string) => void) {
  const texts = useTexts();
  const { language } = useLanguage();
  const [startingUnitId, setStartingUnitId] = useState<string | null>(null);
  // A ref rather than state, so a second tap in the same moment already sees it
  const startingSession = useRef(false);

  async function start(unitId: string) {
    // One session at a time; a second tap would open two screens
    if (startingSession.current) {
      return;
    }
    startingSession.current = true;
    setStartingUnitId(unitId);
    try {
      const session = await startSession(unitId, language);
      router.push({ pathname: '/session/[sessionId]', params: { sessionId: session.id } });
    } catch (error) {
      onError(errorText(error, texts, texts.studentHome.startFailed));
    } finally {
      startingSession.current = false;
      setStartingUnitId(null);
    }
  }

  return { startingUnitId, start };
}
