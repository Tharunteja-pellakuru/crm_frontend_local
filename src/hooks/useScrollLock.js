import { useEffect } from 'react';

/**
 * Hook to lock body scroll when a modal is open.
 * @param {boolean} isLocked - Whether the scroll should be locked.
 */
export const useScrollLock = (isLocked) => {
  useEffect(() => {
    if (typeof document === 'undefined' || !isLocked) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = 'var(--scrollbar-width, 0px)';

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [isLocked]);
};
