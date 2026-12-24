import { Routes } from '@angular/router';
import type { OrderPage } from './orders/order-page/order-page';

export const routes: Routes = [
  {
    path: 'orders',
    title: 'Orders · Parcelwise',
    loadComponent: () => import('./orders/orders-page/orders-page').then((m) => m.OrdersPage),
  },
  {
    path: 'orders/:id',
    title: ({ params }) => `${String(params['id'])} · Parcelwise`,
    loadComponent: () => import('./orders/order-page/order-page').then((m) => m.OrderPage),
    canDeactivate: [(page: OrderPage) => page.canLeave()],
  },
  { path: '**', redirectTo: 'orders' },
];
