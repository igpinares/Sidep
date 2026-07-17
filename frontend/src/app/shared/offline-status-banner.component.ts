import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BorradorLocalService } from '../services/borrador-local.service';
import { BorradorSyncService } from '../services/borrador-sync.service';

@Component({
  selector: 'app-offline-status-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (!enLinea() || borradoresPendientes() > 0) {
      <div
        class="fixed bottom-4 left-1/2 z-[200] w-[min(96vw,28rem)] -translate-x-1/2 rounded-xl border px-4 py-3 text-sm shadow-lg"
        [class.border-amber-600/50]="!enLinea()"
        [class.bg-amber-950/95]="!enLinea()"
        [class.text-amber-100]="!enLinea()"
        [class.border-sky-600/50]="enLinea() && borradoresPendientes() > 0"
        [class.bg-sky-950/95]="enLinea() && borradoresPendientes() > 0"
        [class.text-sky-100]="enLinea() && borradoresPendientes() > 0"
        role="status"
      >
        @if (!enLinea()) {
          <p class="font-medium">Sin conexión</p>
          <p class="mt-1 text-xs opacity-90">
            Puedes seguir trabajando; los borradores se guardan en este dispositivo y se sincronizarán al
            reconectar.
          </p>
        } @else if (borradoresPendientes() > 0) {
          <p class="font-medium">{{ borradoresPendientes() }} borrador(es) pendiente(s) de sincronizar</p>
          <p class="mt-1 text-xs opacity-90">Se enviarán automáticamente cuando haya conexión estable.</p>
        }
      </div>
    }
  `,
})
export class OfflineStatusBannerComponent implements OnInit, OnDestroy {
  private readonly borradorLocal = inject(BorradorLocalService);
  private readonly borradorSync = inject(BorradorSyncService);

  readonly enLinea = signal(typeof navigator !== 'undefined' ? navigator.onLine : true);
  readonly borradoresPendientes = signal(0);

  private readonly onOnline = () => {
    this.enLinea.set(true);
    this.actualizarConteo();
    this.borradorSync.sincronizarPendientes({ silencioso: true });
  };
  private readonly onOffline = () => {
    this.enLinea.set(false);
    this.actualizarConteo();
  };

  ngOnInit(): void {
    this.actualizarConteo();
    window.addEventListener('online', this.onOnline);
    window.addEventListener('offline', this.onOffline);
  }

  ngOnDestroy(): void {
    window.removeEventListener('online', this.onOnline);
    window.removeEventListener('offline', this.onOffline);
  }

  private actualizarConteo(): void {
    this.borradoresPendientes.set(this.borradorLocal.listarTodos().length);
  }
}
