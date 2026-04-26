export type Message = {
  id: string;
  role: 'user' | 'model';
  content: string;
  emotion?: string;
};

export type Emotion =
  | '[NORMAL]'
  | '[HAPPY]'
  | '[PROUD]'
  | '[ANGRY]'
  | '[NAUGHTY]'
  | '[BORED]'
  | '[SHOCK]'
  | '[DORO_VIRUS]';

export type Clone = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  img: string;
};

export type Cake = {
  id: number;
  x: number;
  y: number;
};

export type PomodoroState = 'idle' | 'work' | 'rest';

export type Selection = {
  text: string;
  x: number;
  y: number;
};
