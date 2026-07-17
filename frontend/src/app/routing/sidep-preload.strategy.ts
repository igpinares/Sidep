import { Injectable } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, of, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';

/**
 * Precarga solo módulos de uso frecuente (prioridad 0–1).
 * El resto se precarga al hover del menú (ver MainLayout).
 */
@Injectable()
export class SidepPreloadStrategy implements PreloadingStrategy {
  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (!route.loadComponent && !route.loadChildren) {
      return of(null);
    }

    const priority = Number(route.data?.['preloadPriority'] ?? 99);
    if (priority > 1) {
      return of(null);
    }

    const delayMs = priority <= 0 ? 80 : 350;

    return timer(delayMs).pipe(
      switchMap(
        () =>
          new Observable<unknown>((subscriber) => {
            const run = () => {
              load().subscribe({
                next: (v) => subscriber.next(v),
                error: (e) => subscriber.error(e),
                complete: () => subscriber.complete(),
              });
            };
            if (typeof requestIdleCallback === 'function') {
              requestIdleCallback(run, { timeout: 800 });
            } else {
              setTimeout(run, 0);
            }
          }),
      ),
    );
  }
}
