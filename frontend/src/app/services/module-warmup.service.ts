import { Injectable, inject } from '@angular/core';
import { catchError, of } from 'rxjs';
import { CarrosService } from './carros.service';
import { PartesService } from './partes.service';
import { ChecklistsService } from './checklists.service';
import { ConfiguracionesService } from './configuraciones.service';
import { DashboardService } from './dashboard.service';

/**
 * Calienta caché HTTP y servicios tras el login para que el cambio de módulo sea instantáneo.
 */
@Injectable({ providedIn: 'root' })
export class ModuleWarmupService {
  private readonly carros = inject(CarrosService);
  private readonly partes = inject(PartesService);
  private readonly checklists = inject(ChecklistsService);
  private readonly config = inject(ConfiguracionesService);
  private readonly dashboard = inject(DashboardService);
  private hecho = false;

  calentarTrasLogin(): void {
    if (this.hecho) return;
    this.hecho = true;

    const run = () => {
      this.carros.listar().pipe(catchError(() => of([]))).subscribe();
      this.partes.metricas().pipe(catchError(() => of(null))).subscribe();
      this.partes
        .listarPagina({ page: 1, pageSize: 10 })
        .pipe(catchError(() => of(null)))
        .subscribe();
      this.checklists.getHistorial(undefined, 'UNIDAD').pipe(catchError(() => of(null))).subscribe();
      this.checklists.getHistorial().pipe(catchError(() => of(null))).subscribe();
      this.config.obtenerOperativa().pipe(catchError(() => of(null))).subscribe();
      this.dashboard
        .resumen(new Date().getFullYear(), 'todos', 'todas')
        .pipe(catchError(() => of(null)))
        .subscribe();
    };

    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(run, { timeout: 1200 });
    } else {
      setTimeout(run, 200);
    }
  }

  reset(): void {
    this.hecho = false;
  }
}
