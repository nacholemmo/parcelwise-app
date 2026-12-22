import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Alert } from '../ui/alert/alert';
import { Badge } from '../ui/badge/badge';
import { Button } from '../ui/button/button';
import { EmptyState } from '../ui/empty-state/empty-state';
import { Control } from '../ui/field/control';
import { Field } from '../ui/field/field';
import { Icon } from '../ui/icon/icon';
import { Pagination } from '../ui/pagination/pagination';
import { Panel } from '../ui/panel/panel';
import { Skeleton } from '../ui/skeleton/skeleton';

/** Temporary page to review the base components. The orders list replaces it. */
@Component({
  selector: 'app-preview',
  imports: [Alert, Badge, Button, Control, EmptyState, Field, Icon, Pagination, Panel, Skeleton],
  templateUrl: './preview.html',
  styles: `
    :host {
      display: grid;
      gap: var(--space-lg);
      padding: var(--space-lg) var(--space-xl);
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-sm);
    }

    .fields {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: var(--space-md);
    }
  `,
})
export class Preview {
  private readonly root = inject(DOCUMENT).documentElement;
  protected readonly page = signal(1);

  protected toggleTheme(): void {
    this.root.dataset['theme'] = this.root.dataset['theme'] === 'dark' ? 'light' : 'dark';
  }
}
