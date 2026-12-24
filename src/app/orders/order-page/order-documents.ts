import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, ReactiveFormsModule } from '@angular/forms';
import { Badge } from '../../ui/badge/badge';
import { Button } from '../../ui/button/button';
import { EmptyState } from '../../ui/empty-state/empty-state';
import { Control } from '../../ui/field/control';
import { Field } from '../../ui/field/field';
import { Icon } from '../../ui/icon/icon';
import { Panel } from '../../ui/panel/panel';
import { createDocumentForm, documentErrors, DocumentForm, nextDocumentId } from '../order-form';
import { DOCUMENT_TYPES, IsoDate, OrderDocument } from '../order.model';

/**
 * The documents of the order form. It edits the FormArray of its parent, so nothing is sent
 * until the whole order is saved, and "Discard" also brings back a removed document.
 */
@Component({
  selector: 'app-order-documents',
  imports: [Badge, Button, Control, EmptyState, Field, Icon, Panel, ReactiveFormsModule],
  templateUrl: './order-documents.html',
  styleUrl: './order-documents.css',
})
export class OrderDocuments implements OnInit {
  readonly documents = input.required<FormArray<DocumentForm>>();
  readonly orderId = input.required<string>();
  readonly today = input.required<IsoDate>();
  readonly editable = input(false);

  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly types = DOCUMENT_TYPES;
  protected readonly openId = signal<string | null>(null);

  ngOnInit(): void {
    // Reactive forms are not signals: when the parent changes the array, this view must be told.
    this.documents()
      .events.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.changeDetector.markForCheck();
      });
  }

  protected error(document: DocumentForm, field: keyof OrderDocument): string | null {
    return document.controls[field].touched ? (documentErrors(document)[field] ?? null) : null;
  }

  protected add(): void {
    if (!this.closeOpen()) return;
    const id = nextDocumentId(
      this.orderId(),
      this.documents().controls.map((document) => document.getRawValue()),
    );
    const document: OrderDocument = {
      id,
      type: 'Warranty Deed',
      instrumentNumber: '',
      recordedDate: '',
      parties: '',
      pages: 1,
      needsReview: false,
    };
    this.documents().push(createDocumentForm(document, this.today()));
    this.open(id);
  }

  protected edit(document: DocumentForm): void {
    if (this.closeOpen()) this.open(document.controls.id.value);
  }

  protected done(document: DocumentForm): void {
    if (this.closeOpen()) this.focus(`[data-edit="${document.controls.id.value}"]`);
  }

  protected remove(index: number): void {
    this.documents().removeAt(index);
    this.focus('[data-add]');
  }

  private open(id: string): void {
    this.openId.set(id);
    this.focus('.control');
  }

  /** An invalid document stays open, so an error is never hidden in a closed row. */
  private closeOpen(): boolean {
    const document = this.documents().controls.find(
      ({ controls }) => controls.id.value === this.openId(),
    );
    if (document?.invalid) {
      document.markAllAsTouched();
      this.focus('[aria-invalid]');
      return false;
    }
    this.openId.set(null);
    return true;
  }

  private focus(selector: string): void {
    afterNextRender(
      () => {
        this.host.querySelector<HTMLElement>(selector)?.focus();
      },
      { injector: this.injector },
    );
  }
}
