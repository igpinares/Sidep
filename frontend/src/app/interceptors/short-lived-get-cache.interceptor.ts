import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { tap } from 'rxjs/operators';

const TTL_MS = 300_000;

type Entry = { at: number; body: unknown };

const cache = new Map<string, Entry>();

function pathSinQuery(url: string): string {
  const noHash = url.split('#')[0] ?? url;
  const noQuery = noHash.split('?')[0] ?? noHash;
  try {
    if (/^https?:\/\//i.test(noQuery)) {
      return new URL(noQuery).pathname;
    }
  } catch {
    /* relativo */
  }
  return noQuery;
}

function debeCachearse(urlCompleto: string): boolean {
  const p = pathSinQuery(urlCompleto);
  if (p.endsWith('/api/operaciones/partes/metricas') || p.endsWith('/api/partes/metricas')) {
    return true;
  }
  if (p.includes('/api/dashboard/resumen')) {
    return true;
  }
  if (p.endsWith('/api/auth/mi-navegacion')) {
    return true;
  }
  if (p.endsWith('/api/rrhh/configuracion-operativa') || p.endsWith('/api/branding-public')) {
    return true;
  }
  if (/\/api\/logistica\/carros$/.test(p)) {
    return true;
  }
  if (p.endsWith('/api/usuarios/selector')) {
    return true;
  }
  if (/\/api\/(?:operaciones\/)?partes\/pagina$/.test(p)) {
    return true;
  }
  if (p.includes('/api/logistica/checklist/historial')) {
    return true;
  }
  if (p.includes('/api/logistica/checklist/plantillas')) {
    return true;
  }
  if (p.includes('/api/logistica/carros/historial-general')) {
    return true;
  }
  if (p.endsWith('/api/usuarios') || /\/api\/usuarios\/selector$/.test(p)) {
    return true;
  }
  return false;
}

function esMutacionPartes(rutaSinQuery: string): boolean {
  if (!/^\/api\/(?:operaciones\/)?partes\b/.test(rutaSinQuery)) {
    return false;
  }
  return !rutaSinQuery.endsWith('/metricas') && !rutaSinQuery.endsWith('/pagina');
}

function invalidarCachesLecturaFrecuente(): void {
  const keys = [...cache.keys()];
  for (const k of keys) {
    const p = pathSinQuery(k);
    if (
      p.endsWith('/api/operaciones/partes/metricas') ||
      p.endsWith('/api/partes/metricas') ||
      p.includes('/api/dashboard/resumen') ||
      /\/api\/(?:operaciones\/)?partes\/pagina$/.test(p)
    ) {
      cache.delete(k);
    }
  }
}

function invalidarCachesCarros(): void {
  const keys = [...cache.keys()];
  for (const k of keys) {
    if (/\/api\/logistica\/carros$/.test(pathSinQuery(k))) {
      cache.delete(k);
    }
  }
}

/**
 * GET con TTL corto: datos maestros y lecturas frecuentes al navegar entre módulos.
 */
export const shortLivedGetCacheInterceptor: HttpInterceptorFn = (req, next) => {
  const url = req.url;
  const rutaBase = pathSinQuery(url);

  if (req.method !== 'GET') {
    if (esMutacionPartes(rutaBase)) {
      invalidarCachesLecturaFrecuente();
    }
    if (/^\/api\/logistica\/carros\b/.test(rutaBase)) {
      invalidarCachesCarros();
    }
    return next(req);
  }

  if (!debeCachearse(url)) {
    return next(req);
  }

  const clave = req.urlWithParams;
  const entrada = cache.get(clave);
  const ahora = Date.now();
  if (entrada && ahora - entrada.at < TTL_MS) {
    return of(new HttpResponse({ status: 200, body: entrada.body, url: req.url }));
  }

  return next(req).pipe(
    tap({
      next: (ev) => {
        if (ev instanceof HttpResponse) {
          cache.set(clave, { at: Date.now(), body: ev.body });
        }
      },
    }),
  );
};
