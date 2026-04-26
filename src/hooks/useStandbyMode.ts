import { useState, useEffect, useRef, useCallback } from 'react';

export const useStandbyMode = () => {
  const [isStandbyMode, setIsStandbyMode] = useState(false);
  const [dvdPos, setDvdPos] = useState({ x: 0, y: 0 });
  const [showFireworks, setShowFireworks] = useState(false);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const requestRef = useRef<number>();
  const dvdStateRef = useRef({ x: 0, y: 0, vx: 4, vy: 4 });
  const isStandbyModeRef = useRef(isStandbyMode);

  useEffect(() => {
    isStandbyModeRef.current = isStandbyMode;
  }, [isStandbyMode]);

  const updateDvd = useCallback(() => {
    if (!isStandbyModeRef.current) return;

    const size = 128;
    let { x, y, vx, vy } = dvdStateRef.current;

    x += vx;
    y += vy;

    let hitX = false;
    let hitY = false;

    if (x <= 0) {
      x = 0;
      vx = Math.abs(vx);
      hitX = true;
    } else if (x + size >= window.innerWidth) {
      x = window.innerWidth - size;
      vx = -Math.abs(vx);
      hitX = true;
    }

    if (y <= 0) {
      y = 0;
      vy = Math.abs(vy);
      hitY = true;
    } else if (y + size >= window.innerHeight) {
      y = window.innerHeight - size;
      vy = -Math.abs(vy);
      hitY = true;
    }

    if (hitX || hitY) {
      // No sound on wall hit

      // Check corner hit
      const isCornerX = x <= 5 || x + size >= window.innerWidth - 5;
      const isCornerY = y <= 5 || y + size >= window.innerHeight - 5;

      if (isCornerX && isCornerY) {
        setShowFireworks(true);
        setTimeout(() => setShowFireworks(false), 3000);
      }
    }

    dvdStateRef.current = { x, y, vx, vy };
    setDvdPos({ x, y });

    requestRef.current = requestAnimationFrame(updateDvd);
  }, []);

  useEffect(() => {
    if (isStandbyMode) {
      requestRef.current = requestAnimationFrame(updateDvd);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isStandbyMode, updateDvd]);

  const handleActivity = useCallback(() => {
    if (isStandbyModeRef.current) {
      setIsStandbyMode(false);
      setShowFireworks(false);
    }

    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    inactivityTimerRef.current = setTimeout(() => {
      setIsStandbyMode(true);
      dvdStateRef.current = {
        x: window.innerWidth / 2 - 64,
        y: window.innerHeight / 2 - 64,
        vx: 4 * (Math.random() > 0.5 ? 1 : -1),
        vy: 4 * (Math.random() > 0.5 ? 1 : -1),
      };
      setDvdPos({ x: dvdStateRef.current.x, y: dvdStateRef.current.y });
    }, 1 * 60 * 1000); // 1 minute
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('scroll', handleActivity);

    handleActivity(); // Start initially

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [handleActivity]);

  return {
    isStandbyMode,
    setIsStandbyMode,
    dvdPos,
    showFireworks,
    setShowFireworks,
    handleActivity,
  };
};
