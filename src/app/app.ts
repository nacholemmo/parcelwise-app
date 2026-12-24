import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { distinctUntilChanged, filter, map, skip } from 'rxjs';
import { PageFocus } from './core/page-focus';
import { Header } from './layout/header';

@Component({
  imports: [Header, RouterOutlet],
  selector: 'app-root',
  template: `
    <!-- Handled in code: with a base href, "#main" alone would leave the current page. -->
    <a class="skip-link" href="#main" (click)="$event.preventDefault(); main.focus()">
      Skip to content
    </a>
    <app-header />
    <main #main id="main" tabindex="-1"><router-outlet /></main>
  `,
  styleUrl: './app.css',
})
export class App {
  constructor() {
    const focus = inject(PageFocus);
    // Without a page load, nothing tells a screen reader that the page changed. Filters only
    // change the query, so they keep the focus, and so does the first page.
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        map(({ urlAfterRedirects }) => urlAfterRedirects.split('?')[0]),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        focus.toHeading();
      });
  }
}
