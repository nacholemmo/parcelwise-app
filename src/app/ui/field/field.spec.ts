import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Control } from './control';
import { Field } from './field';

@Component({
  imports: [Field, Control],
  template: `
    <app-field label="Due date" [hint]="hint()" [error]="error()">
      <input appControl />
    </app-field>
  `,
})
class Host {
  readonly hint = signal<string | null>(null);
  readonly error = signal<string | null>(null);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const input = element.querySelector('input');
  if (!input) throw new Error('Input not rendered');
  const description = () =>
    element.querySelector(`#${input.getAttribute('aria-describedby') ?? 'none'}`)?.textContent;
  return { fixture, input, description };
}

describe('Field', () => {
  it('labels the control and adds no description by default', async () => {
    const { input } = await setup();
    expect(input.labels?.[0]?.textContent).toBe('Due date');
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('describes the control with the hint, and with the error when there is one', async () => {
    const { fixture, input, description } = await setup();

    fixture.componentInstance.hint.set('2 days past due date');
    await fixture.whenStable();
    expect(description()).toBe('2 days past due date');
    expect(input.hasAttribute('aria-invalid')).toBe(false);

    fixture.componentInstance.error.set('Enter a due date');
    await fixture.whenStable();
    expect(description()).toBe('Enter a due date');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});
