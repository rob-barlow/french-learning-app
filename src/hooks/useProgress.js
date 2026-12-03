// The user's saved progress: their settings and their piles, kept in localStorage.
//
// This is the one place that knows where progress is stored. (Syncing piles to the server
// for signed-in users would plug in here without touching the quiz or the UI.)

import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, STORAGE_KEY } from '../lib/constants.js';

// localStorage can be unavailable (private mode, blocked), so every access is guarded.
function load() {
  const fresh = { settings: DEFAULT_SETTINGS, piles: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.settings) {
      return {
        settings: { ...DEFAULT_SETTINGS, ...saved.settings },
        piles: saved.piles || {},
      };
    }
  } catch {
    // fall through to a fresh start
  }
  return fresh;
}

export function useProgress() {
  const [progress, setProgress] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // not being able to save is not fatal
    }
  }, [progress]);

  const setSettings = settings => setProgress(p => ({ ...p, settings }));

  // pile = 'dont' | 'sometimes' | 'always', or null to take the verb out of every pile
  const setPile = (verb, pile) =>
    setProgress(p => {
      const piles = { ...p.piles };
      if (pile) piles[verb] = pile;
      else delete piles[verb];
      return { ...p, piles };
    });

  const clearPiles = () => setProgress(p => ({ ...p, piles: {} }));

  return { settings: progress.settings, piles: progress.piles, setSettings, setPile, clearPiles };
}
