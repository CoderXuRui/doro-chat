import { useState, useEffect, useCallback } from 'react';
import { EMOTIONS } from '../constants/emotions';
import { playError, playMagic, playBoing } from '../utils/audio';

export const useEmotion = () => {
  const [currentEmotion, setCurrentEmotion] = useState<string>(EMOTIONS.NORMAL);
  const [virusLevel, setVirusLevel] = useState(0);
  const [clickCount, setClickCount] = useState(0);
  const [showFakeError, setShowFakeError] = useState(false);

  const isCorrupted = virusLevel >= 100;

  // Play emotion sounds
  useEffect(() => {
    if (currentEmotion === EMOTIONS.ANGRY || currentEmotion === EMOTIONS.DORO_VIRUS) {
      playError();
    } else if (currentEmotion === EMOTIONS.HAPPY) {
      playMagic();
    } else if (currentEmotion === EMOTIONS.SHOCK) {
      playBoing();
    }
  }, [currentEmotion]);

  // Virus level changes
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (currentEmotion === EMOTIONS.ANGRY || currentEmotion === EMOTIONS.DORO_VIRUS) {
      interval = setInterval(() => {
        setVirusLevel((prev) => {
          if (prev >= 100) return 100;
          return prev + 1;
        });
      }, 200);
    } else {
      interval = setInterval(() => {
        setVirusLevel((prev) => {
          if (prev >= 100) return 100;
          return Math.max(0, prev - 2);
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentEmotion]);

  const clearVirus = useCallback(() => {
    setVirusLevel(0);
    setClickCount(0);
  }, []);

  const handleFakeErrorDismiss = useCallback(() => {
    setShowFakeError(false);
    setCurrentEmotion(EMOTIONS.PROUD);
  }, []);

  return {
    currentEmotion,
    setCurrentEmotion,
    virusLevel,
    setVirusLevel,
    clickCount,
    setClickCount,
    showFakeError,
    setShowFakeError,
    isCorrupted,
    clearVirus,
    handleFakeErrorDismiss,
  };
};
