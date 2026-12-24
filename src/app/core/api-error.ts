import { HttpErrorResponse } from '@angular/common/http';
import { isRecord } from './browser-storage';

export function isNotFound(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}

/** Turns any failure of an API call into a sentence for the user. */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Something went wrong. Try again.';
  if (error.status === 0) return 'Could not reach the server. Check your connection and try again.';

  // 4xx messages explain what to fix. 5xx details are of no use to the user.
  const body: unknown = error.error;
  if (error.status < 500 && isRecord(body) && typeof body['message'] === 'string') {
    return body['message'];
  }
  return `The order service is not available (HTTP ${String(error.status)}). Try again.`;
}
