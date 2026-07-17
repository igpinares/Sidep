import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthLocalStorageService } from '../core/auth/auth-local-storage.service';

let renovando: Promise<string | null> | null = null;

export const refreshTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(AuthLocalStorageService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401) {
        return throwError(() => err);
      }
      if (req.url.includes('/api/auth/login') || req.url.includes('/api/auth/refresh')) {
        return throwError(() => err);
      }
      const refresh = storage.getRefreshToken();
      if (!refresh) {
        return throwError(() => err);
      }
      if (!renovando) {
        renovando = fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: refresh }),
        })
          .then(async (r) => {
            if (!r.ok) return null;
            const body = await r.json();
            const token = body?.data?.token as string | undefined;
            const nuevoRefresh = body?.data?.refreshToken as string | undefined;
            if (!token) return null;
            storage.setToken(token);
            if (nuevoRefresh) storage.setRefreshToken(nuevoRefresh);
            return token;
          })
          .finally(() => {
            renovando = null;
          });
      }
      return from(renovando).pipe(
        switchMap((token) => {
          if (!token) return throwError(() => err);
          return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
        }),
      );
    }),
  );
};
