export const formatTime = (secs: number): string => {
  const minutes = Math.floor(secs / 60);
  const seconds = secs % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export const getInitialMessage = (): string => {
  const hour = new Date().getHours();
  if (hour >= 0 && hour < 5) {
    return '这么晚了还不睡，是想变成 Doro 的夜宵吗？Doro!';
  } else if (hour >= 6 && hour < 10) {
    return '哈欠... 早上好。我的早安吻，或者早安蛋糕呢？Doro!';
  } else {
    return '找我有什么事吗？Doro!';
  }
};
