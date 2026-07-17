import { CommonModule, formatDate } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AccesoSensibleItemDto } from '../../models/auditoria.dto';
import { AuditoriaService } from '../../services/auditoria.service';
import { ToastService } from '../../services/toast.service';
import { mensajeApiError } from '../../utils/api-error.util';
import { SidepIconsModule } from '../../shared/sidep-icons.module';

@Component({
  selector: 'app-auditoria-datos-sensibles',
  standalone: true,
  imports: [CommonModule, FormsModule, SidepIconsModule],
  templateUrl: './auditoria-datos-sensibles.component.html',
})
export class AuditoriaDatosSensiblesComponent implements OnInit {
  private readonly auditoria = inject(AuditoriaService);
  private readonly toast = inject(ToastService);

  loading = true;
  error: string | null = null;
  items: AccesoSensibleItemDto[] = [];

  pagina = 1;
  total = 0;
  totalPaginas = 1;
  readonly tamanioPagina = 20;

  filtroRut = '';
  filtroTipoDato = '';
  filtroDesde = '';
  filtroHasta = '';

  readonly tiposDato = [
    { codigo: 'LICENCIA_MEDICA', label: 'Licencias médicas' },
    { codigo: 'PARTE_PACIENTES', label: 'Partes con pacientes' },
    { codigo: 'PERFIL_USUARIO', label: 'Perfil de usuario' },
  ];

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.loading = true;
    this.error = null;

    this.auditoria
      .listarAccesosSensibles({
        page: this.pagina,
        pageSize: this.tamanioPagina,
        rut: this.filtroRut,
        tipoDato: this.filtroTipoDato,
        desde: this.filtroDesde,
        hasta: this.filtroHasta,
      })
      .subscribe({
        next: (res) => {
          this.items = res.items;
          this.total = res.total;
          this.totalPaginas = res.totalPages;
          this.loading = false;
        },
        error: (err) => {
          const msg = mensajeApiError(err, 'No se pudo cargar el registro de accesos sensibles.');
          this.error = msg;
          this.toast.error(msg);
          this.loading = false;
        },
      });
  }

  filtrar(): void {
    this.pagina = 1;
    this.cargar();
  }

  limpiarFiltros(): void {
    this.filtroRut = '';
    this.filtroTipoDato = '';
    this.filtroDesde = '';
    this.filtroHasta = '';
    this.pagina = 1;
    this.cargar();
  }

  cambiarPagina(delta: number): void {
    const nueva = this.pagina + delta;
    if (nueva < 1 || nueva > this.totalPaginas) return;
    this.pagina = nueva;
    this.cargar();
  }

  etiquetaTipo(codigo: string): string {
    return this.tiposDato.find((t) => t.codigo === codigo)?.label ?? codigo;
  }

  fechaHora(iso: string): string {
    return formatDate(iso, 'dd/MM/yyyy HH:mm', 'es-CL');
  }
}
