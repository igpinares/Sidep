import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import type { ConfiguracionOperativaDto, ConfiguracionSistemaDto, TipoEmergenciaItemDto } from '../models/configuracion.dto';

@Injectable({ providedIn: 'root' })
export class ConfiguracionesService {
  private readonly http = inject(HttpClient);
  private operativaCache$?: Observable<ConfiguracionOperativaDto>;
  private brandingCache$?: Observable<{ nombreCompania: string }>;

  /** Configuración completa — solo ADMIN (pantalla Administración · Configuraciones). */
  obtener(): Observable<ConfiguracionSistemaDto> {
    return this.http.get<ConfiguracionSistemaDto>('/api/rrhh/configuraciones');
  }

  /** Datos operativos para catálogo, PDF y UI general (cualquier usuario autenticado). */
  obtenerOperativa(force = false): Observable<ConfiguracionOperativaDto> {
    if (force || !this.operativaCache$) {
      this.operativaCache$ = this.http
        .get<ConfiguracionOperativaDto>('/api/rrhh/configuracion-operativa')
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.operativaCache$;
  }

  /** Sin autenticación: nombre de compañía para login y lockup. */
  brandingPublic(force = false): Observable<{ nombreCompania: string }> {
    if (force || !this.brandingCache$) {
      this.brandingCache$ = this.http
        .get<{ nombreCompania: string }>('/api/branding-public')
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.brandingCache$;
  }

  invalidarCaches(): void {
    this.operativaCache$ = undefined;
    this.brandingCache$ = undefined;
  }

  guardar(payload: ConfiguracionSistemaDto): Observable<ConfiguracionSistemaDto> {
    return this.http.put<ConfiguracionSistemaDto>('/api/rrhh/configuraciones', payload).pipe(
      tap(() => this.invalidarCaches()),
    );
  }

  /** Solo ADMIN y CAPITÁN (backend). */
  guardarTiposEmergencia(tiposEmergencia: TipoEmergenciaItemDto[]): Observable<ConfiguracionSistemaDto> {
    return this.http
      .put<ConfiguracionSistemaDto>('/api/rrhh/configuraciones/tipos-emergencia', {
        tiposEmergencia,
      })
      .pipe(tap(() => this.invalidarCaches()));
  }

  /** PNG o JPEG, máx. 2 MB. El archivo queda en `/uploads/compania-logo.*` y los PDF lo usan con prioridad. */
  subirLogoCompania(file: File): Observable<{ ok: boolean; path: string }> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<{ ok: boolean; path: string }>('/api/rrhh/configuraciones/logo-compania', fd);
  }
}
