import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Button } from '../ui/button/button';
import { Control } from '../ui/field/control';
import { Field } from '../ui/field/field';
import { Icon } from '../ui/icon/icon';
import { FAILURE_MODES, FailureMode, MockApiSettings } from './mock-api-settings';
import { MockDatabase } from './mock-database';

/**
 * Controls of the simulated API, so anyone can see the loading and error states.
 * The native popover closes with Escape or an outside click and returns the focus.
 */
@Component({
  selector: 'app-demo-panel',
  imports: [Button, Control, Field, Icon],
  template: `
    <button appButton type="button" popovertarget="demo-panel">
      <app-icon name="sliders" /> Demo settings
    </button>
    <section id="demo-panel" popover aria-labelledby="demo-panel-title">
      <h2 id="demo-panel-title">Demo settings</h2>
      <p>This demo has no server. Requests are simulated and changes stay in this browser.</p>
      <app-field label="Response delay">
        <select appControl #delay (change)="setDelay(delay.value)">
          @for (option of delays; track option.ms) {
            <option [value]="option.ms" [selected]="option.ms === config().delayMs">
              {{ option.label }}
            </option>
          }
        </select>
      </app-field>
      <app-field label="Failing requests">
        <select appControl #failures (change)="setFailures(failures.value)">
          @for (mode of failureModes; track mode) {
            <option [value]="mode" [selected]="mode === config().failures">
              {{ failureLabels[mode] }}
            </option>
          }
        </select>
      </app-field>
      <button appButton type="button" (click)="restoreData()">Discard my changes and reload</button>
    </section>
  `,
  styles: `
    section {
      position: fixed;
      inset: calc(var(--header-height) + var(--space-xs)) var(--space-xl) auto auto;
      width: 280px;
      margin: 0;
      padding: var(--space-lg);
      border: var(--border-width) solid var(--color-outline);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
      color: var(--color-on-surface);
    }

    /* Only while open: display would override the hidden state of a closed popover. */
    section:popover-open {
      display: grid;
      gap: var(--space-md);
    }

    p {
      color: var(--color-on-surface-variant);
      font: var(--text-body-sm);
    }
  `,
})
export class DemoPanel {
  private readonly settings = inject(MockApiSettings);
  private readonly database = inject(MockDatabase);
  private readonly document = inject(DOCUMENT);

  protected readonly config = this.settings.config;
  protected readonly failureModes = FAILURE_MODES;
  protected readonly failureLabels: Record<FailureMode, string> = {
    none: 'None',
    reads: 'Loading data',
    writes: 'Saving changes',
    all: 'All requests',
  };
  protected readonly delays = [
    { ms: 0, label: 'None' },
    { ms: 400, label: '0.4 seconds' },
    { ms: 1500, label: '1.5 seconds' },
    { ms: 4000, label: '4 seconds' },
  ];

  protected setDelay(value: string): void {
    this.settings.update({ delayMs: Number(value) });
  }

  protected setFailures(value: string): void {
    const failures = FAILURE_MODES.find((mode) => mode === value);
    if (failures) this.settings.update({ failures });
  }

  protected restoreData(): void {
    this.database.reset();
    this.document.location.reload();
  }
}
