'use client';

import { useEffect, useState } from 'react';
import { GoogleAnalytics } from '@next/third-parties/google';

export default function DeferredAnalytics({ gaId }: { gaId: string }) {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    let triggered = false;
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const trigger = () => {
      if (triggered) return;
      triggered = true;
      setShouldLoad(true);
      cleanup();
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', trigger);
      window.removeEventListener('keydown', trigger);
      window.removeEventListener('scroll', trigger);
      if (idleId !== null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    };

    window.addEventListener('pointerdown', trigger, {
      once: true,
      passive: true,
    });
    window.addEventListener('keydown', trigger, { once: true, passive: true });
    window.addEventListener('scroll', trigger, { once: true, passive: true });

    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(trigger, { timeout: 3000 });
    } else {
      timeoutId = setTimeout(trigger, 2500);
    }

    return cleanup;
  }, []);

  if (!shouldLoad) return null;

  return <GoogleAnalytics gaId={gaId} />;
}
