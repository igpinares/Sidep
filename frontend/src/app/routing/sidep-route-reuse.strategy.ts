import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, DetachedRouteHandle, RouteReuseStrategy } from '@angular/router';

/**
 * Rutas hoja reutilizables (sin parámetros dinámicos).
 * No incluir shells con `children` (bolso-trauma, auditoría): rompen el router-outlet.
 */
const REUSE_URL_KEYS = new Set([
  '__dashboard__',
  'partes',
  'carros',
  'checklist',
  'checklist-era',
  'licencias-medicas',
  'analitica-operacional',
  'usuarios',
  'catalogo-emergencias',
  'configuraciones',
  'bolso-trauma',
  'auditoria/dashboard',
  'auditoria/checklists',
  'auditoria/usuarios',
  'auditoria/log',
  'auditoria/datos-sensibles',
]);

function esShellConHijos(route: ActivatedRouteSnapshot): boolean {
  const children = route.routeConfig?.children ?? [];
  return children.some((c) => c.loadComponent != null || c.loadChildren != null);
}

function storageKey(route: ActivatedRouteSnapshot): string | null {
  if (!route.routeConfig?.loadComponent) return null;
  const selfPath = route.routeConfig.path ?? '';
  if (selfPath.includes(':')) return null;
  if (esShellConHijos(route)) return null;

  const segments = route.pathFromRoot.flatMap((r) => r.url).map((s) => s.path);
  const key = segments.length > 0 ? segments.join('/') : '__dashboard__';
  return REUSE_URL_KEYS.has(key) ? key : null;
}

@Injectable()
export class SidepRouteReuseStrategy implements RouteReuseStrategy {
  private readonly handles = new Map<string, DetachedRouteHandle>();

  shouldDetach(route: ActivatedRouteSnapshot): boolean {
    return storageKey(route) != null;
  }

  store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle): void {
    const key = storageKey(route);
    if (key) this.handles.set(key, handle);
  }

  shouldAttach(route: ActivatedRouteSnapshot): boolean {
    const key = storageKey(route);
    return key != null && this.handles.has(key);
  }

  retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle | null {
    const key = storageKey(route);
    return key ? (this.handles.get(key) ?? null) : null;
  }

  shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
    return future.routeConfig === curr.routeConfig;
  }

  clear(key?: string): void {
    if (key) {
      this.handles.delete(key);
      return;
    }
    this.handles.clear();
  }
}
