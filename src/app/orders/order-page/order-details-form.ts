import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { User } from '../../session/user.model';
import { Alert } from '../../ui/alert/alert';
import { Button } from '../../ui/button/button';
import { Control } from '../../ui/field/control';
import { Field } from '../../ui/field/field';
import { Panel } from '../../ui/panel/panel';
import { daysBetween, isIsoDate, isOverdue } from '../order-dates';
import {
  changedFields,
  createDocumentForm,
  DocumentForm,
  orderErrors,
  orderValidator,
  readDocument,
  sameDocuments,
} from '../order-form';
import { EditableField, editableFields, selectableStatuses } from '../order-permissions';
import { NOTES_MAX_LENGTH } from '../order-validation';
import {
  IsoDate,
  OrderChanges,
  OrderStatus,
  OrderWithDocuments,
  Researcher,
  SEARCH_TYPES,
  SearchType,
} from '../order.model';
import { OrderDocuments } from './order-documents';

/** Order fields and documents in one reactive form, saved together. */
@Component({
  selector: 'app-order-details-form',
  imports: [Alert, Button, Control, Field, OrderDocuments, Panel, ReactiveFormsModule],
  templateUrl: './order-details-form.html',
  styleUrl: './order-details-form.css',
})
export class OrderDetailsForm {
  readonly order = input.required<OrderWithDocuments>();
  readonly user = input.required<User>();
  readonly researchers = input.required<Researcher[]>();
  readonly today = input.required<IsoDate>();
  readonly saving = input(false);
  readonly saved = input(false);
  readonly saveError = input<string | null>(null);

  readonly save = output<OrderChanges>();
  readonly discarded = output();

  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly searchTypes = SEARCH_TYPES;

  protected readonly editable = computed(() => editableFields(this.user(), this.order()));
  protected readonly statuses = computed(() => {
    const { status } = this.order();
    const selectable = selectableStatuses(this.user());
    // A researcher cannot choose "Completed", but must see it on a completed order.
    return selectable.includes(status) ? selectable : [...selectable, status];
  });
  protected readonly permissionNote = computed(() => {
    if (this.editable().size === 0) return 'Read only: you can edit your own open orders.';
    return this.editable().has('county') ? null : 'You can edit the status, notes and documents.';
  });

  private readonly builder = inject(NonNullableFormBuilder);
  protected readonly form = this.builder.group({
    searchType: this.builder.control<SearchType>('Full Search'),
    status: this.builder.control<OrderStatus>('Pending'),
    // A select has no null value, so an empty string stands for "Unassigned".
    researcherId: '',
    dueDate: '',
    county: '',
    state: '',
    parcelId: '',
    propertyAddress: '',
    vestedOwner: '',
    notes: '',
    documents: new FormArray<DocumentForm>([]),
  });

  /** The form value as a signal, so the rest can be derived from it. */
  private readonly draft = signal(this.readDraft());

  /**
   * Compared with the saved order instead of using `form.dirty`: typing a value back to the
   * original is not a change, and text typed while saving still counts as unsaved.
   */
  private readonly changes = computed((): OrderChanges => {
    const { documents, ...fields } = this.draft();
    const order = this.order();
    return {
      ...changedFields(order, fields),
      ...(!sameDocuments(order.documents, documents) && { documents }),
    };
  });
  readonly dirty = computed(() => Object.keys(this.changes()).length > 0);

  protected readonly dueDateHint = computed(() => {
    const { dueDate, status } = this.draft();
    if (!isIsoDate(dueDate) || !isOverdue({ dueDate, status }, this.today())) return null;
    const days = daysBetween(dueDate, this.today());
    return `${String(days)} ${days === 1 ? 'day' : 'days'} past due date`;
  });
  protected readonly notesHint = computed(
    () => `${String(this.draft().notes.length)} / ${String(NOTES_MAX_LENGTH)}`,
  );
  protected readonly statusMessage = computed(() => {
    if (this.saving()) return 'Saving…';
    if (this.dirty()) return 'Unsaved changes';
    return this.saved() ? 'All changes saved' : '';
  });

  constructor() {
    this.form.addValidators(orderValidator(() => ({ ...this.order(), ...this.readDraft() })));
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.draft.set(this.readDraft());
    });
    // Runs on creation and when another user signs in, but not after a save: `editable` keeps
    // the same value, so whatever was typed in the meantime stays.
    effect(() => {
      this.editable();
      untracked(() => {
        this.fill();
      });
    });
  }

  protected error(field: Exclude<EditableField, 'documents'>): string | null {
    return this.form.controls[field].touched ? (orderErrors(this.form)[field] ?? null) : null;
  }

  protected submit(): void {
    if (this.saving() || !this.dirty()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      afterNextRender(
        () => {
          this.host.querySelector<HTMLElement>('[aria-invalid]')?.focus();
        },
        { injector: this.injector },
      );
      return;
    }
    this.save.emit(this.changes());
  }

  protected discard(): void {
    if (this.saving() || !this.dirty()) return;
    this.fill();
    this.discarded.emit();
  }

  /** Puts the saved order in the form and disables what this user cannot change. */
  private fill(): void {
    const { documents, researcherId, ...order } = this.order();
    const { documents: list, ...fields } = this.form.controls;

    this.form.reset({ ...order, researcherId: researcherId ?? '' });
    list.clear();
    for (const document of documents) list.push(createDocumentForm(document, this.today()));

    for (const [field, control] of [...Object.entries(fields), ['documents', list] as const]) {
      if (this.editable().has(field)) control.enable();
      else control.disable();
    }
  }

  private readDraft() {
    const { researcherId, state, ...value } = this.form.getRawValue();
    return {
      ...value,
      researcherId: researcherId || null,
      state: state.trim().toUpperCase(),
      documents: this.form.controls.documents.controls.map(readDocument),
    };
  }
}
