import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';

@Component({ template: '<h1 tabindex="-1">List</h1><button type="button">Next</button>' })
class ListPage {}

@Component({ template: '<h1 tabindex="-1">Detail</h1>' })
class DetailPage {}

describe('App', () => {
  it('moves the focus to the heading of a new page, but not when only the query changes', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'orders', component: ListPage },
          { path: 'orders/:id', component: DetailPage },
        ]),
      ],
    });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    const go = async (url: string) => {
      await router.navigateByUrl(url);
      await fixture.whenStable();
    };

    await go('/orders');
    expect(document.activeElement).toBe(document.body);

    const next = page.querySelector<HTMLElement>('main button');
    next?.focus();
    await go('/orders?page=2');
    expect(document.activeElement).toBe(next);

    await go('/orders/PW-2026-00001');
    expect(document.activeElement?.textContent).toBe('Detail');
  });
});
