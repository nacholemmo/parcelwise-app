import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'orders',
    title: 'Orders · Parcelwise',
    loadComponent: () => import('./orders/orders-page/orders-page').then((m) => m.OrdersPage),
  },
  { path: '**', redirectTo: 'orders' },
];
