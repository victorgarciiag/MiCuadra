import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Api } from './api.service';
import { Auth } from './auth.service';
import { AvisosStore } from './avisos.store';
import { Caballo } from './models';
import { Avatar } from './ui/avatar.component';
import { Campana } from './ui/campana.component';
import { Icono } from './ui/icono.component';
import { MensajesComponent } from './ui/mensajes';

@Component({
  selector: 'app-root',
  host: { '[class.con-menu]': 'auth.conectado()' },
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, Avatar, Icono, Campana, MensajesComponent],
  template: `
    @if (!auth.conectado()) {
      <router-outlet />
    } @else {
      <aside>
        <a routerLink="/" class="marca" (click)="alInicio()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18M3 13h18M5 6v13M19 6v13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          MiCuadra
        </a>

        <nav>
          @for (e of enlaces; track e.ruta) {
            <a [routerLink]="e.ruta" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: e.ruta === '/' }">
              <mc-icono [nombre]="e.icono" /> {{ e.nombre }}
              @if (e.ruta === '/' && avisos.urgentes()) { <span class="globo">{{ avisos.urgentes() }}</span> }
            </a>
          }
        </nav>

        <div class="grupo">
          <p>Mis caballos</p>
          @for (c of caballos(); track c.id) {
            <a [routerLink]="['/caballos', c.id]" routerLinkActive="activo">
              <mc-avatar [nombre]="c.nombre" [foto]="c.foto" [tam]="22" /> {{ c.nombre }}
            </a>
          }
        </div>

        <div class="cuenta">
          <a routerLink="/cuenta" routerLinkActive="activo" class="quien" title="Mi cuenta">
            <span class="avatar-usuario" aria-hidden="true">{{ inicial() }}</span>
            <span class="nombre">{{ auth.usuario()?.nombre || auth.usuario()?.username }}</span>
          </a>
          <button class="salir" (click)="auth.logout()" title="Cerrar sesión" aria-label="Cerrar sesión"><mc-icono nombre="salir" /></button>
        </div>
      </aside>

      <div class="contenido">
        <header class="barra">
          <a routerLink="/" class="marca-movil" (click)="alInicio()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18M3 13h18M5 6v13M19 6v13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            MiCuadra
          </a>
          <label class="buscador">
            <mc-icono nombre="buscar" />
            <input type="search" placeholder="Buscar caballo…" [(ngModel)]="busqueda" (keydown.enter)="buscar()" list="caballos-lista" aria-label="Buscar caballo">
            <datalist id="caballos-lista">
              @for (c of caballos(); track c.id) { <option [value]="c.nombre"></option> }
            </datalist>
          </label>
          <div class="acciones">
            <mc-campana />
            <a routerLink="/cuenta" class="avatar-usuario movil" aria-label="Mi cuenta">{{ inicial() }}</a>
          </div>
        </header>
        <main><router-outlet /></main>
      </div>

      <nav class="inferior" aria-label="Navegación principal">
        @for (e of enlaces; track e.ruta) {
          <a [routerLink]="e.ruta" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: e.ruta === '/' }" (click)="e.ruta === '/' && alInicio()">
            <span class="icono"><mc-icono [nombre]="e.icono" />
              @if (e.ruta === '/' && avisos.urgentes()) { <span class="punto"></span> }
            </span>
            {{ e.nombre }}
          </a>
        }
      </nav>
    }
    <mc-mensajes />
  `,
  styles: `
    :host(.con-menu) { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }
    aside {
      position: sticky; top: 0; height: 100vh; overflow-y: auto;
      display: flex; flex-direction: column; gap: 28px; padding: 22px 14px;
      background: var(--lateral); color: #fff;
    }
    .marca { display: flex; align-items: center; gap: 10px; padding: 0 10px; color: #fff; text-decoration: none; font-weight: 800; font-size: 18px; letter-spacing: -.02em; }
    .marca svg { width: 24px; height: 24px; }
    nav, .grupo { display: flex; flex-direction: column; gap: 2px; }
    nav a, .grupo a, .quien {
      display: flex; align-items: center; gap: 12px; padding: 9px 12px; border-radius: 10px;
      color: rgba(255,255,255,.82); text-decoration: none; font-weight: 500;
    }
    nav a:hover, .grupo a:hover, .quien:hover { background: var(--lateral-hover); color: #fff; }
    nav a.activo, .grupo a.activo, .quien.activo { background: var(--lateral-activo); color: #fff; font-weight: 600; }
    .grupo { padding-top: 20px; border-top: 1px solid rgba(255,255,255,.1); }
    .grupo p { margin: 0 0 6px; padding: 0 12px; font-size: 12px; font-weight: 600; color: rgba(255,255,255,.5); }
    .globo { margin-left: auto; min-width: 22px; padding: 1px 7px; border-radius: 999px; background: #E5484D; color: #fff; font-size: 12px; font-weight: 700; text-align: center; }

    .cuenta { margin-top: auto; display: flex; align-items: center; gap: 4px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.1); }
    .quien { flex: 1; min-width: 0; padding: 7px 10px; }
    .nombre { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; }
    .avatar-usuario { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,.16); color: #fff; font-weight: 700; font-size: 13px; text-decoration: none; }
    .salir { background: none; padding: 8px; color: rgba(255,255,255,.7); }
    .salir:hover { background: var(--lateral-hover); color: #fff; }

    .contenido { min-width: 0; display: flex; flex-direction: column; }
    .barra { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px clamp(16px, 3vw, 40px); background: var(--papel); border-bottom: 1px solid var(--linea); color: var(--texto); }
    .buscador { flex-direction: row; align-items: center; gap: 8px; width: min(360px, 100%); padding: 0 12px; border-radius: 12px; background: var(--fondo); color: var(--tenue); }
    .buscador input { flex: 1; border: 0; background: none; padding: 10px 0; box-shadow: none; }
    .acciones { display: flex; align-items: center; gap: 6px; }
    .avatar-usuario.movil { display: none; }
    main { padding: 32px clamp(16px, 3vw, 40px) 64px; max-width: 1200px; width: 100%; }

    .marca-movil, .inferior { display: none; }

    /* Móvil: menú lateral fuera, barra superior compacta y pestañas abajo */
    @media (max-width: 820px) {
      :host(.con-menu) { display: block; }
      aside { display: none; }
      .barra {
        position: sticky; top: 0; z-index: 20; --boton-hover: rgba(255,255,255,.1);
        padding: 10px 16px; padding-top: max(10px, env(safe-area-inset-top));
        background: var(--lateral); border-bottom: 0; color: #fff;
      }
      .marca-movil { display: flex; align-items: center; gap: 8px; color: #fff; text-decoration: none; font-weight: 800; font-size: 18px; letter-spacing: -.02em; }
      .marca-movil svg { width: 22px; height: 22px; }
      .buscador { display: none; }
      .avatar-usuario.movil { display: grid; width: 32px; height: 32px; margin-left: 4px; }
      main { padding: 20px 16px calc(84px + env(safe-area-inset-bottom)); }

      .inferior {
        position: fixed; inset: auto 0 0 0; z-index: 20;
        display: grid; grid-template-columns: repeat(4, 1fr);
        padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
        background: var(--papel); border-top: 1px solid var(--linea);
      }
      .inferior a {
        display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 0;
        color: var(--tenue); text-decoration: none; font-size: 11px; font-weight: 600;
      }
      .inferior .icono { position: relative; display: grid; place-items: center; width: 52px; height: 30px; border-radius: 999px; }
      .inferior a.activo { color: var(--acento); }
      .inferior a.activo .icono { background: var(--acento-suave); }
      .punto { position: absolute; top: 3px; right: 12px; width: 8px; height: 8px; border-radius: 50%; background: #E5484D; }
    }
  `,
})
export class AppComponent {
  private api = inject(Api);
  private router = inject(Router);
  readonly auth = inject(Auth);
  readonly avisos = inject(AvisosStore);

  readonly enlaces = [
    { ruta: '/', nombre: 'Inicio', icono: 'inicio' },
    { ruta: '/caballos', nombre: 'Caballos', icono: 'caballos' },
    { ruta: '/concursos', nombre: 'Concursos', icono: 'concursos' },
    { ruta: '/gastos', nombre: 'Gastos', icono: 'gastos' },
  ];
  caballos = signal<Caballo[]>([]);
  inicial = computed(() => (this.auth.usuario()?.nombre || this.auth.usuario()?.username || '?').charAt(0).toUpperCase());
  busqueda = '';

  constructor() {
    // Se refresca al navegar para reflejar caballos nuevos o cuidados recién apuntados
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      if (!this.auth.conectado()) { this.caballos.set([]); this.avisos.vaciar(); return; }
      this.api.caballos().subscribe(c => this.caballos.set(c));
      this.avisos.cargar();
    });
  }

  /** El logo siempre lleva al inicio; si ya estás ahí, sube arriba */
  alInicio() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  buscar() {
    const texto = this.busqueda.trim().toLowerCase();
    const caballo = this.caballos().find(c => c.nombre.toLowerCase().includes(texto));
    if (texto && caballo) {
      this.busqueda = '';
      this.router.navigate(['/caballos', caballo.id]);
    }
  }
}
