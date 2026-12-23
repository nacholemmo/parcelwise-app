import { Component, computed, ElementRef, inject, input, OnInit, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { User } from '../../session/user.model';
import { Button } from '../../ui/button/button';
import { Control } from '../../ui/field/control';
import { Field } from '../../ui/field/field';
import { changedFields, orderErrors, orderValidator } from '../order-form';
import { editableFields, selectableStatuses } from '../order-permissions';
import { OrderRow } from '../order-query';
import {
  Order,
  OrderChanges,
  OrderStatus,
  Researcher,
  SEARCH_TYPES,
  SearchType,
} from '../order.model';

/**
 * A table row in edit mode. The draft is local: the store hears about it only on save.
 * Each control is bound on its own because HTML does not allow a form inside a row.
 */
@Component({
  // The tr must stay a direct child of the table body.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'tr[appOrderEditRow]',
  imports: [Button, Control, Field, ReactiveFormsModule],
  templateUrl: './order-edit-row.html',
  styleUrl: './order-edit-row.css',
  host: { '(keydown.escape)': 'cancelled.emit()' },
})
export class OrderEditRow implements OnInit {
  readonly order = input.required<OrderRow>({ alias: 'appOrderEditRow' });
  readonly user = input.required<User>();
  readonly researchers = input.required<Researcher[]>();
  readonly selectable = input(false);
  readonly saved = output<OrderChanges>();
  readonly cancelled = output();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly searchTypes = SEARCH_TYPES;
  protected readonly statuses = computed(() => selectableStatuses(this.user()));
  protected readonly editable = computed(() => editableFields(this.user(), this.order()));

  private readonly builder = inject(NonNullableFormBuilder);
  protected readonly form = this.builder.group({
    searchType: this.builder.control<SearchType>('Full Search'),
    // A select has no null value, so an empty string stands for "Unassigned".
    researcherId: '',
    dueDate: '',
    status: this.builder.control<OrderStatus>('Pending'),
  });

  ngOnInit(): void {
    // Filled once: a later update of the list must not erase what the user is typing.
    const { searchType, researcherId, dueDate, status } = this.order();
    this.form.setValue({ searchType, researcherId: researcherId ?? '', dueDate, status });
    this.form.addValidators(orderValidator(() => ({ ...this.order(), ...this.draft() })));
    this.form.updateValueAndValidity();
    // The control exists after this first render, and the user expects to type right away.
    setTimeout(() => {
      this.host.querySelector<HTMLElement>('.control')?.focus();
    });
  }

  /** The order was valid when the row opened, so any error comes from this edit. */
  protected error(field: keyof Order): string | null {
    return this.form.touched ? (orderErrors(this.form)[field] ?? null) : null;
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      // Wait for aria-invalid to render, then take the user to the first problem.
      setTimeout(() => {
        this.host.querySelector<HTMLElement>('[aria-invalid]')?.focus();
      });
      return;
    }
    const changes = changedFields(this.order(), this.draft());
    if (Object.keys(changes).length > 0) this.saved.emit(changes);
    else this.cancelled.emit();
  }

  private draft() {
    const value = this.form.getRawValue();
    return { ...value, researcherId: value.researcherId || null };
  }
}
