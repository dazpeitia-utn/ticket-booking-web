export type Visibility = {
  isHidden: () => boolean;
  /** Returns a function that stops listening. */
  subscribe: (onChange: () => void) => () => void;
};

export const documentVisibility: Visibility = {
  isHidden: () => document.visibilityState === 'hidden',
  subscribe: (onChange) => {
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  },
};
