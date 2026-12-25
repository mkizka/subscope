let current: number;

export const resetClock = () => {
  current = Date.now() - 24 * 60 * 60 * 1000;
};

export const nextDate = () => {
  current += 1000;
  return new Date(current);
};
