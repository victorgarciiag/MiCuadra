import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { AvisosStore, diasHasta } from '../avisos.store';
import { Aviso, TIPOS_SALUD } from '../models';
import { Avatar } from './avatar.component';
import { Icono } from './icono.component';

/** Campana de la barra superior: abre la lista de cuidados pendientes */
@Component({
  selector: 'mc-campana',
  imports: [DatePipe, Avatar, Icono],
  template: `
    <button class="boton-campana" (click)="abierto.set(!abierto())" [class.abierto]="abierto()"
            [attr.aria-expanded]="abierto()" [attr.aria-label]="avisos.urgentes() + ' cuidados pendientes'">
      <mc-icono nombre="campana" />
      @if (avisos.urgentes()) { <span class="globo">{{ avisos.urgentes() }}</span> }
    </button>

    @if (abierto()) {
      <div class="panel" role="dialog" aria-label="Cuidados pendientes">
        <header>
          <h2>Cuidados pendientes</h2>
          <span class="tenue pequeno">Próximos 30 días</span>
        </header>
        <ul>
          @for (a of avisos.lista(); track a.caballoId + a.tipo) {
            <li>
              <button class="aviso" (click)="ir(a)">
                <mc-avatar [nombre]="a.caballo" [tam]="34" />
                <span class="texto">
                  <strong>{{ TIPOS_SALUD[a.tipo] }}</strong>
                  <span>{{ a.caballo }} · {{ a.fecha | date:'d MMM' }}</span>
                </span>
                <span class="etiqueta" [class.roja]="dias(a) < 0" [class.ambar]="dias(a) >= 0 && dias(a) <= 7">{{ cuando(a) }}</span>
              </button>
              <button class="hecho" (click)="avisos.hecho(a)" title="Apuntarlo como hecho hoy">Hecho</button>
            </li>
          } @empty {
            <li class="vacio"><span>🎉</span>Todo al día. No hay nada pendiente en los próximos 30 días.</li>
          }
        </ul>
      </div>
    }
  `,
  styles: `
    :host { position: relative; }
    .boton-campana { position: relative; display: grid; place-items: center; width: 40px; height: 40px; min-height: 0; padding: 0; border-radius: 50%; background: none; color: inherit; }
    .boton-campana:hover, .boton-campana.abierto { background: var(--boton-hover, var(--fondo)); }
    .globo { position: absolute; top: 2px; right: -2px; min-width: 18px; padding: 0 5px; border-radius: 999px; background: #E5484D; color: #fff; font-size: 11px; font-weight: 700; line-height: 18px; }

    .panel {
      position: absolute; z-index: 30; top: calc(100% + 10px); right: 0; width: 380px; max-height: min(520px, 75vh); overflow-y: auto;
      background: var(--papel); color: var(--texto); border: 1px solid var(--linea); border-radius: 16px; box-shadow: 0 18px 48px rgba(34, 38, 31, .16);
      animation: abrir .15s ease-out;
    }
    @keyframes abrir { from { opacity: 0; transform: translateY(-4px); } }
    header { display: flex; align-items: baseline; justify-content: space-between; padding: 16px 18px 10px; }
    ul { list-style: none; margin: 0; padding: 0 8px 8px; }
    li { display: flex; align-items: center; gap: 6px; border-radius: 12px; }
    li:hover { background: var(--fondo); }
    .aviso { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 10px; background: none; color: inherit; text-align: left; font-weight: 400; }
    .aviso:hover { background: none; }
    .texto { flex: 1; min-width: 0; display: grid; }
    .texto span { font-size: 13px; color: var(--tenue); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hecho { flex: none; margin-right: 8px; padding: 6px 12px; min-height: 0; font-size: 13px; background: var(--acento-suave); color: var(--acento); }
    .hecho:hover { background: var(--acento); color: #fff; }
    .vacio { display: grid; justify-items: center; gap: 6px; padding: 28px 24px; text-align: center; color: var(--tenue); font-size: 14px; }
    .vacio:hover { background: none; }
    .vacio span { font-size: 28px; }

    /* Móvil: hoja a todo el ancho bajo la barra */
    @media (max-width: 820px) {
      :host { position: static; }
      .panel { position: fixed; top: calc(60px + env(safe-area-inset-top)); left: 8px; right: 8px; width: auto; max-height: calc(100dvh - 160px); }
    }
  `,
})
export class Campana {
  readonly avisos = inject(AvisosStore);
  private router = inject(Router);
  private host = inject(ElementRef<HTMLElement>);
  readonly TIPOS_SALUD = TIPOS_SALUD;
  abierto = signal(false);

  dias(a: Aviso) { return diasHasta(a.fecha); }

  cuando(a: Aviso) {
    const d = diasHasta(a.fecha);
    if (d < 0) return d === -1 ? 'AYER' : `HACE ${-d} DÍAS`;
    if (d === 0) return 'HOY';
    return d === 1 ? 'MAÑANA' : `EN ${d} DÍAS`;
  }

  ir(a: Aviso) {
    this.abierto.set(false);
    this.router.navigate(['/caballos', a.caballoId], { queryParams: { ver: 'salud' } });
  }

  @HostListener('document:click', ['$event'])
  fuera(e: MouseEvent) {
    if (this.abierto() && !this.host.nativeElement.contains(e.target as Node)) this.abierto.set(false);
  }

  @HostListener('document:keydown.escape')
  escape() { this.abierto.set(false); }
}
