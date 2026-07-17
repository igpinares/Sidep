import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  provideRouter,
  RouteReuseStrategy,
  withInMemoryScrolling,
  withPreloading,
} from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth.interceptor';
import { shortLivedGetCacheInterceptor } from './interceptors/short-lived-get-cache.interceptor';
import { refreshTokenInterceptor } from './interceptors/refresh-token.interceptor';
import { SidepPreloadStrategy } from './routing/sidep-preload.strategy';
import { SidepRouteReuseStrategy } from './routing/sidep-route-reuse.strategy';

/**
 * Configuración global: locale, HTTP, router con precarga de chunks y reutilización de pantallas.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'es-CL' },
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(
      withInterceptors([authInterceptor, refreshTokenInterceptor, shortLivedGetCacheInterceptor]),
    ),
    { provide: RouteReuseStrategy, useClass: SidepRouteReuseStrategy },
    SidepPreloadStrategy,
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'disabled',
        anchorScrolling: 'enabled',
      }),
      withPreloading(SidepPreloadStrategy),
    ),
  ],
};
