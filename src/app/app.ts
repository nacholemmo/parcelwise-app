import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './layout/header';

@Component({
  imports: [Header, RouterOutlet],
  selector: 'app-root',
  template: `
    <app-header />
    <main><router-outlet /></main>
  `,
})
export class App {}
