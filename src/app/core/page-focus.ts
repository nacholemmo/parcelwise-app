import { DOCUMENT } from '@angular/common';
import { afterNextRender, inject, Injector, Service } from '@angular/core';

/**
 * When the focused element disappears, the browser sends the focus to the top of the document
 * and keyboard users lose their place. One rule for all those cases: go to the page heading.
 */
@Service()
export class PageFocus {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  toHeading(): void {
    afterNextRender(
      () => {
        this.document.querySelector<HTMLElement>('main h1')?.focus();
      },
      { injector: this.injector },
    );
  }
}
