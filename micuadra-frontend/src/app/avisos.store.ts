import { Injectable, computed, inject, signal } from '@angular/core';
import { Api } from './api.service';
import { Aviso, TIPOS_SALUD, hoyIso } from './models';
import { Mensajes } from './ui/mensajes';

/** Días que faltan (negativo si ya pasó) */
export const diasHasta = (fecha: string) =>
  Math.round((new Date(fecha + 'T12:00').getTime() - new Date().setHours(12, 0, 0, 0)) / 86_400_000);

/** Cuidados pendientes de los próximos 30 días (o atrasados), compartidos por la campana, el menú y el inicio */
@Injectable({ providedIn: 'root' })
export class AvisosStore {
  private api = inject(Api);
  private mensajes = inject(Mensajes);

  readonly lista = signal<Aviso[]>([]);
  /** Lo urgente: atrasado o en los próximos 7 días */
  readonly urgentes = computed(() => this.lista().filter(a => diasHasta(a.fecha) <= 7).length);

  cargar() { this.api.avisos().subscribe(a => this.lista.set(a)); }
  vaciar() { this.lista.set([]); }

  /** Lo apunta como hecho hoy; el backend calcula la próxima fecha */
  hecho(a: Aviso) {
    this.api.crearSalud(a.caballoId, { tipo: a.tipo, fecha: hoyIso() }).subscribe(() => {
      this.mensajes.ok(`${TIPOS_SALUD[a.tipo]} de ${a.caballo}: hecho hoy`);
      this.cargar();
    });
  }
}
