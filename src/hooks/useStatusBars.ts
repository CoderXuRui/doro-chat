import { useState, useEffect, useCallback } from 'react';

export const useStatusBars = () => {
  const [affection, setAffection] = useState(50);
  const [hunger, setHunger] = useState(80);
  const [stamina, setStamina] = useState(100);
  const [isSleeping, setIsSleeping] = useState(false);
  const [sleepClickCount, setSleepClickCount] = useState(0);

  // Decrease hunger over time, recover stamina if sleeping
  useEffect(() => {
    const timer = setInterval(() => {
      setHunger((prev) => {
        if (prev <= 1) {
          // Logic for hidden buttons moved to parent
        }
        return Math.max(0, prev - 1);
      });

      setStamina((prev) => {
        if (isSleeping) {
          const next = Math.min(100, prev + 2);
          if (next >= 100) {
            setIsSleeping(false);
            setSleepClickCount(0);
          }
          return next;
        }
        return prev;
      });
    }, 10000);

    return () => clearInterval(timer);
  }, [isSleeping]);

  const feed = useCallback(() => {
    setHunger((prev) => Math.min(100, prev + 20));
    setAffection((prev) => Math.min(100, prev + 10));
  }, []);

  const wakeUp = useCallback(() => {
    setIsSleeping(false);
    setSleepClickCount(0);
    setStamina(20);
  }, []);

  const makeSleep = useCallback(() => {
    setIsSleeping(true);
  }, []);

  return {
    affection,
    setAffection,
    hunger,
    setHunger,
    stamina,
    setStamina,
    isSleeping,
    setIsSleeping,
    sleepClickCount,
    setSleepClickCount,
    feed,
    wakeUp,
    makeSleep,
  };
};
