import { useState, useEffect, useCallback } from 'react';
import { PomodoroState } from '../types';
import { formatTime } from '../utils/format';

export const usePomodoro = () => {
  const [pomoState, setPomoState] = useState<PomodoroState>('idle');
  const [pomoWorkMinutes, setPomoWorkMinutes] = useState(25);
  const [pomoRestMinutes, setPomoRestMinutes] = useState(5);
  const [pomoTime, setPomoTime] = useState(25 * 60);

  // Reset time when work minutes change in idle state
  useEffect(() => {
    if (pomoState === 'idle') {
      setPomoTime(pomoWorkMinutes * 60);
    }
  }, [pomoWorkMinutes, pomoState]);

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (pomoState !== 'idle' && pomoTime > 0) {
      interval = setInterval(() => setPomoTime((prev) => prev - 1), 1000);
    } else if (pomoTime === 0) {
      if (pomoState === 'work') {
        setPomoState('rest');
        setPomoTime(pomoRestMinutes * 60);
        return { emotion: '[HAPPY]', message: '工作结束了！现在是 Doro 的玩耍时间！Doro!' };
      } else if (pomoState === 'rest') {
        setPomoState('idle');
        setPomoTime(pomoWorkMinutes * 60);
        return { emotion: '[PROUD]', message: '休息结束。继续去干活吧，别想偷懒！Doro!' };
      }
    }
    return () => clearInterval(interval);
  }, [pomoState, pomoTime, pomoWorkMinutes, pomoRestMinutes]);

  const startWork = useCallback(() => {
    setPomoState('work');
    setPomoTime(pomoWorkMinutes * 60);
  }, [pomoWorkMinutes]);

  const stop = useCallback(() => {
    setPomoState('idle');
    setPomoTime(pomoWorkMinutes * 60);
  }, [pomoWorkMinutes]);

  return {
    pomoState,
    setPomoState,
    pomoWorkMinutes,
    setPomoWorkMinutes,
    pomoRestMinutes,
    setPomoRestMinutes,
    pomoTime,
    setPomoTime,
    formatTime,
    startWork,
    stop,
  };
};
