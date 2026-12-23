import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DemoPanel } from '../mock-api/demo-panel';
import { SessionStore } from '../session/session.store';
import { DEMO_USERS, Role } from '../session/user.model';
import { Button } from '../ui/button/button';
import { Control } from '../ui/field/control';
import { Field } from '../ui/field/field';
import { Icon } from '../ui/icon/icon';

@Component({
  selector: 'app-header',
  imports: [Button, Control, DemoPanel, Field, Icon, RouterLink, RouterLinkActive],
  template: `
    <header>
      <a class="brand" routerLink="/orders">
        <span class="logo"><app-icon name="checklist" /></span>
        Parcelwise
      </a>
      <nav aria-label="Main">
        <a routerLink="/orders" routerLinkActive="is-active" ariaCurrentWhenActive="page">Orders</a>
      </nav>
      <app-demo-panel />
      <button
        appButton
        type="button"
        [iconOnly]="true"
        [attr.aria-label]="themeLabel()"
        (click)="session.toggleTheme()"
      >
        <app-icon [name]="session.theme() === 'dark' ? 'sun' : 'moon'" />
      </button>
      <app-field label="Signed in as (simulated)" [labelHidden]="true">
        <select appControl #user (change)="session.signInAs(user.value)">
          @for (option of users; track option.id) {
            <option [value]="option.id" [selected]="option.id === session.userId()">
              {{ option.name }} · {{ roleLabels[option.role] }}
            </option>
          }
        </select>
      </app-field>
    </header>
  `,
  styleUrl: './header.css',
})
export class Header {
  protected readonly session = inject(SessionStore);
  protected readonly users = DEMO_USERS;
  protected readonly roleLabels: Record<Role, string> = {
    coordinator: 'Coordinator',
    researcher: 'Researcher',
  };
  protected readonly themeLabel = computed(() =>
    this.session.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
  );
}
