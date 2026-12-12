/**
 * Injectable clock utility so time-sensitive domain logic (e.g. upcoming events,
 * booking/cancellation cutoffs) remains deterministic in tests without monkeypatching Date.
 */
let nowProvider = () => new Date();

export const now = () => nowProvider();

export const setClock = (dateOrProvider) => {
  if (typeof dateOrProvider === 'function') {
    nowProvider = dateOrProvider;
    return;
  }

  const fixedTime = new Date(dateOrProvider).getTime();
  nowProvider = () => new Date(fixedTime);
};

export const resetClock = () => {
  nowProvider = () => new Date();
};

