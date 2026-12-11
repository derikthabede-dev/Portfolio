/* ==========================================================================
   AUTH INTERCEPTOR — adds the owner token to API calls; logs out on 401.
   ========================================================================== */
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.token;
  const isApiCall = request.url.startsWith(environment.apiUrl);

  const authorised = token && isApiCall
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorised).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && isApiCall && token) auth.logout();
      return throwError(() => error);
    })
  );
};