import { BLACKLIST } from '../constants/phrases';

export const filterText = (text: string): string => {
  let filtered = text;
  BLACKLIST.forEach((word) => {
    filtered = filtered.replaceAll(word, '[Doro已屏蔽]');
  });
  return filtered;
};
