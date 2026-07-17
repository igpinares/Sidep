import { Injectable } from '@angular/core';

/**
 * Precarga chunks lazy al pasar el mouse sobre el menú (antes del click).
 */
@Injectable({ providedIn: 'root' })
export class ChunkPrefetchService {
  private readonly cargados = new Set<string>();

  prefetch(path: string): void {
    const key = path === '/' ? '/' : path.replace(/\/$/, '');
    if (this.cargados.has(key)) return;
    this.cargados.add(key);

    const loader = this.loaderFor(key);
    if (!loader) return;
    void loader().catch(() => {
      this.cargados.delete(key);
    });
  }

  private loaderFor(path: string): (() => Promise<unknown>) | null {
    switch (path) {
      case '/':
        return () =>
          import('../pages/dashboard/dashboard.component').then((m) => m.DashboardComponent);
      case '/partes':
        return () =>
          import('../pages/partes/partes-lista.component').then((m) => m.PartesListaComponent);
      case '/carros':
        return () =>
          import('../pages/carros/carros-page.component').then((m) => m.CarrosPageComponent);
      case '/checklist':
        return () =>
          import('../pages/checklist/checklist-selector.component').then(
            (m) => m.ChecklistSelectorComponent,
          );
      case '/checklist-era':
        return () =>
          import('../pages/checklist/checklist-era.component').then((m) => m.ChecklistEraComponent);
      case '/bolso-trauma':
        return () =>
          import('../pages/bolso-trauma/bolso-trauma.component').then((m) => m.BolsoTraumaComponent);
      case '/licencias-medicas':
        return () =>
          import('../pages/licencias/licencias-page.component').then((m) => m.LicenciasPageComponent);
      case '/analitica-operacional':
        return () =>
          import('../pages/analitica/analitica-page.component').then((m) => m.AnaliticaPageComponent);
      case '/usuarios':
        return () =>
          import('../pages/usuarios/usuarios.component').then((m) => m.UsuariosComponent);
      case '/configuraciones':
        return () =>
          import('../pages/configuraciones/configuraciones.component').then(
            (m) => m.ConfiguracionesComponent,
          );
      case '/catalogo-emergencias':
        return () =>
          import('../pages/catalogo-tipos-emergencia/catalogo-tipos-emergencia.component').then(
            (m) => m.CatalogoTiposEmergenciaComponent,
          );
      case '/auditoria':
        return () =>
          import('../pages/auditoria/auditoria-shell.component').then((m) => m.AuditoriaShellComponent);
      default:
        return null;
    }
  }
}
