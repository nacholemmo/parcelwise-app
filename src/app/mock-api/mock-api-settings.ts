import { Service, signal } from '@angular/core';
import { isRecord, readStorage, writeStorage } from '../core/browser-storage';

export const FAILURE_MODES = ['none', 'reads', 'writes', 'all'] as const;
export type FailureMode = (typeof FAILURE_MODES)[number];

export interface MockApiConfig {
  delayMs: number;
  /** A fixed mode instead of a random rate, so a failure can be shown and tested on demand. */
  failures: FailureMode;
}

export const MOCK_SETTINGS_KEY = 'parcelwise.mock-api';
export const MAX_DELAY_MS = 5000;
const DEFAULTS: MockApiConfig = { delayMs: 400, failures: 'none' };

function readConfig(): MockApiConfig {
  const saved = readStorage(MOCK_SETTINGS_KEY);
  if (!isRecord(saved)) return DEFAULTS;
  const { delayMs } = saved;
  return {
    delayMs:
      typeof delayMs === 'number' && delayMs >= 0 && delayMs <= MAX_DELAY_MS
        ? delayMs
        : DEFAULTS.delayMs,
    failures: FAILURE_MODES.find((mode) => mode === saved['failures']) ?? DEFAULTS.failures,
  };
}

@Service()
export class MockApiSettings {
  private readonly state = signal(readConfig());
  readonly config = this.state.asReadonly();

  update(changes: Partial<MockApiConfig>): void {
    this.state.update((config) => ({ ...config, ...changes }));
    writeStorage(MOCK_SETTINGS_KEY, this.state());
  }
}
