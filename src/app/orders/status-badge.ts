import { Component, computed, input } from '@angular/core';
import { Badge, BadgeTone } from '../ui/badge/badge';
import { Icon } from '../ui/icon/icon';
import { OrderStatus } from './order.model';

const TONES: Record<OrderStatus, BadgeTone> = {
  Pending: 'neutral',
  'In progress': 'info',
  'Under review': 'info',
  Completed: 'success',
};

@Component({
  selector: 'app-status-badge',
  imports: [Badge, Icon],
  template: `
    <app-badge [tone]="tone()">
      @if (overdue()) {
        <app-icon name="clock" /> Overdue ·
      }
      {{ status() }}
    </app-badge>
  `,
})
export class StatusBadge {
  readonly status = input.required<OrderStatus>();
  readonly overdue = input(false);
  protected readonly tone = computed(() => (this.overdue() ? 'warning' : TONES[this.status()]));
}
