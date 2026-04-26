export const EMOTIONS = {
  NORMAL: '[NORMAL]',
  HAPPY: '[HAPPY]',
  PROUD: '[PROUD]',
  ANGRY: '[ANGRY]',
  NAUGHTY: '[NAUGHTY]',
  BORED: '[BORED]',
  SHOCK: '[SHOCK]',
  DORO_VIRUS: '[DORO_VIRUS]',
} as const;

export type EmotionType = typeof EMOTIONS[keyof typeof EMOTIONS];
