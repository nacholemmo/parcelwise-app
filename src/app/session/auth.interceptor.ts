import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SessionStore } from './session.store';

export const USER_HEADER = 'X-Demo-User';

/** Identifies the user on every API request, where a real app would send a token. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);
  return next(request.clone({ setHeaders: { [USER_HEADER]: inject(SessionStore).userId() } }));
};
