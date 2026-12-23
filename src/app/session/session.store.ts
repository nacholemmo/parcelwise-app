import { DOCUMENT } from '@angular/common';
import { computed, effect, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { readStorage, writeStorage } from '../core/browser-storage';
import { DEFAULT_USER, findUser } from './user.model';

export type Theme = 'light' | 'dark';

export const USER_KEY = 'parcelwise.user';
export const THEME_KEY = 'parcelwise.theme';

interface SessionState {
  userId: string;
  theme: Theme;
}

function initialTheme(window: Window | null): Theme {
  const saved = readStorage(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  // jsdom, used by the unit tests, does not implement matchMedia.
  const canAsk = window !== null && 'matchMedia' in window;
  return canAsk && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Who is using the app and how it looks. Everything else about the user is derived. */
export const SessionStore = signalStore(
  { providedIn: 'root' },
  withState((): SessionState => ({
    userId: (findUser(readStorage(USER_KEY)) ?? DEFAULT_USER).id,
    theme: initialTheme(inject(DOCUMENT).defaultView),
  })),
  withComputed(({ userId }) => ({
    user: computed(() => findUser(userId()) ?? DEFAULT_USER),
  })),
  withComputed(({ user }) => ({
    isCoordinator: computed(() => user().role === 'coordinator'),
  })),
  withMethods((store) => ({
    signInAs(userId: string): void {
      if (!findUser(userId)) return;
      patchState(store, { userId });
      writeStorage(USER_KEY, userId);
    },
    toggleTheme(): void {
      const theme: Theme = store.theme() === 'dark' ? 'light' : 'dark';
      patchState(store, { theme });
      // Saved only on an explicit choice; until then the app follows the system.
      writeStorage(THEME_KEY, theme);
    },
  })),
  withHooks({
    onInit({ theme }) {
      const root = inject(DOCUMENT).documentElement;
      effect(() => {
        root.dataset['theme'] = theme();
      });
    },
  }),
);
