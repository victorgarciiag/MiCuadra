import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { Auth, mensajeError } from '../auth.service';
import { Icono } from '../ui/icono.component';

/** Login y registro (misma pantalla, según la ruta) */
@Component({
  selector: 'app-acceso',
  imports: [FormsModule, RouterLink, Icono],
  template: `
    <div class="pantalla">
      <section class="portada">
        <div class="marca">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18M3 13h18M5 6v13M19 6v13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          MiCuadra
        </div>

        <div class="mensaje">
          <h2>El cuaderno de tus caballos, siempre a mano.</h2>
          <ul>
            <li><span><mc-icono nombre="diario" /></span>Cada sesión de trabajo, con cómo fue</li>
            <li><span><mc-icono nombre="salud" /></span>Vacunas, herrador y veterinario, con aviso</li>
            <li><span><mc-icono nombre="gastos" /></span>Lo que gastas en cada caballo, mes a mes</li>
          </ul>
        </div>

        <!-- Paisaje: colinas y la valla del logo -->
        <svg class="paisaje" viewBox="0 0 600 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path d="M0 96C110 66 210 62 330 86s200 22 270-6v80H0z" fill="#4C5B51"/>
          <path d="M0 122c120-26 250-30 360-10s170 14 240-4v52H0z" fill="#5A6B5F"/>
          <g stroke="#C9D4CC" stroke-linecap="round" fill="none" opacity=".5" transform="translate(0 16)">
            <path d="M24 94V64M82 83V53M140 77V47M198 74V44M256 79V49M314 86V56M372 92V62M430 96V66M488 95V65M546 90V60" stroke-width="3"/>
            <path d="M24 70 82 59 140 53 198 50 256 55 314 62 372 68 430 72 488 71 546 66M24 81 82 70 140 64 198 61 256 66 314 73 372 79 430 83 488 82 546 77" stroke-width="2.2"/>
          </g>
          <circle cx="500" cy="38" r="18" fill="#E9C46A" opacity=".85"/>
        </svg>
      </section>

      <section class="lado">
        <form (ngSubmit)="enviar()" #f="ngForm">
          <header>
            <h1>{{ registro() ? 'Crea tu cuenta' : 'Hola de nuevo' }}</h1>
            <p>{{ registro() ? 'En un minuto tienes tus caballos dados de alta.' : 'Entra para ver cómo van tus caballos.' }}</p>
          </header>

          @if (registro()) {
            <label>Tu nombre
              <span class="campo"><mc-icono nombre="usuario" />
                <input name="nombre" [(ngModel)]="nombre" autocomplete="given-name" maxlength="100" placeholder="Cómo quieres que te llamemos">
              </span>
            </label>
          }

          <label>Usuario
            <span class="campo"><mc-icono nombre="usuario" />
              <input name="usuario" [(ngModel)]="usuario" required autocomplete="username" autocapitalize="none" spellcheck="false"
                     [pattern]="registro() ? patronUsuario : '.*'" maxlength="30" [placeholder]="registro() ? 'p. ej. victor' : 'Tu usuario'">
            </span>
            @if (registro()) { <small>3 a 30 caracteres: letras, números, punto o guion</small> }
          </label>

          @if (registro()) {
            <label>Email
              <span class="campo"><mc-icono nombre="email" />
                <input name="email" type="email" [(ngModel)]="email" required email autocomplete="email" inputmode="email" placeholder="tu@email.com">
              </span>
            </label>
          }

          <label>Contraseña
            <span class="campo"><mc-icono nombre="candado" />
              <input name="password" [type]="verPassword() ? 'text' : 'password'" [(ngModel)]="password" required
                     [minlength]="registro() ? 8 : 1" maxlength="72" [autocomplete]="registro() ? 'new-password' : 'current-password'"
                     [placeholder]="registro() ? 'Mínimo 8 caracteres' : 'Tu contraseña'">
              <button type="button" class="ver" (click)="verPassword.set(!verPassword())"
                      [attr.aria-label]="verPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'">
                <mc-icono [nombre]="verPassword() ? 'ojo-no' : 'ojo'" />
              </button>
            </span>
          </label>

          @if (error()) { <p class="aviso" role="alert">{{ error() }}</p> }

          <button class="entrar" [disabled]="f.invalid || enviando()">
            @if (enviando()) { <span class="girando"></span> }
            {{ registro() ? 'Crear cuenta' : 'Entrar' }}
          </button>

          <p class="cambio">
            @if (registro()) { ¿Ya tienes cuenta? <a routerLink="/login">Entra</a> }
            @else { ¿Primera vez por aquí? <a routerLink="/registro">Crea tu cuenta</a> }
          </p>
        </form>
      </section>
    </div>
  `,
  styles: `
    .pantalla { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); min-height: 100vh; min-height: 100dvh; background: var(--papel); }

    .portada {
      position: relative; overflow: hidden; display: flex; flex-direction: column; gap: 48px; padding: 44px 52px 200px;
      background: linear-gradient(160deg, #46564B, var(--lateral) 60%); color: #fff;
    }
    .marca { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 20px; letter-spacing: -.02em; }
    .marca svg { width: 26px; height: 26px; }
    .mensaje { margin: auto 0; max-width: 440px; }
    h2 { font-size: clamp(28px, 3vw, 38px); line-height: 1.15; letter-spacing: -.03em; margin: 0 0 28px; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
    li { display: flex; align-items: center; gap: 14px; color: rgba(255,255,255,.86); }
    li span { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border-radius: 12px; background: rgba(255,255,255,.1); }
    .paisaje { position: absolute; inset: auto 0 0 0; width: 100%; height: 190px; }

    .lado { display: grid; place-items: center; padding: 40px 24px; }
    form { display: grid; gap: 16px; width: min(380px, 100%); }
    header { margin-bottom: 8px; }
    h1 { font-size: 30px; letter-spacing: -.03em; }
    header p { margin: 6px 0 0; color: var(--tenue); }
    label { color: var(--texto-2); font-weight: 600; gap: 6px; }
    small { font-weight: 400; color: var(--tenue); font-size: 12px; }

    .campo {
      display: flex; align-items: center; gap: 10px; padding: 0 6px 0 14px; color: var(--tenue);
      border: 1px solid var(--linea); border-radius: 12px; background: var(--fondo); transition: border-color .15s, box-shadow .15s, background .15s;
    }
    .campo:focus-within { border-color: var(--acento); background: var(--papel); box-shadow: 0 0 0 4px var(--acento-suave); color: var(--acento); }
    .campo input { flex: 1; border: 0; background: none; box-shadow: none; padding: 13px 0; font-size: 15px; }
    .campo input:focus { box-shadow: none; }
    .ver { background: none; color: var(--tenue); padding: 8px; min-height: 0; }
    .ver:hover { background: var(--acento-suave); color: var(--acento); }

    .entrar { min-height: 50px; margin-top: 6px; border-radius: 12px; font-size: 15px; box-shadow: 0 8px 20px rgba(59, 72, 64, .22); }
    .entrar:disabled { box-shadow: none; }
    .girando { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%; animation: girar .7s linear infinite; }
    @keyframes girar { to { transform: rotate(360deg); } }

    .aviso { margin: 0; padding: 11px 14px; border-radius: 12px; background: var(--concurso-fondo); color: var(--concurso); font-size: 14px; font-weight: 500; }
    .cambio { margin: 4px 0 0; text-align: center; color: var(--tenue); font-size: 14px; }
    .cambio a { font-weight: 700; text-decoration: none; }
    .cambio a:hover { text-decoration: underline; }

    /* Móvil: portada compacta arriba y el formulario como una hoja que sube */
    @media (max-width: 820px) {
      .pantalla { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
      .portada { gap: 18px; padding: max(28px, env(safe-area-inset-top)) 24px 96px; }
      .mensaje { margin: 0; }
      h2 { font-size: 24px; margin: 0; }
      ul { display: none; }
      .paisaje { height: 100px; }
      .lado { place-items: start center; margin-top: -28px; position: relative; padding: 32px 20px 40px; border-radius: 24px 24px 0 0; background: var(--papel); }
      h1 { font-size: 24px; }
    }
  `,
})
export class AccesoPage {
  private auth = inject(Auth);
  private router = inject(Router);

  /** Viene de la ruta: data: { modo: 'registro' } */
  modo = input<'login' | 'registro'>('login');
  registro = computed(() => this.modo() === 'registro');
  readonly patronUsuario = '[A-Za-z0-9._-]{3,30}';

  nombre = '';
  usuario = '';
  email = '';
  password = '';
  verPassword = signal(false);
  enviando = signal(false);
  error = signal('');

  enviar() {
    this.enviando.set(true);
    this.error.set('');
    const peticion = this.registro()
      ? this.auth.registro({ nombre: this.nombre, username: this.usuario, email: this.email, password: this.password })
      : this.auth.login(this.usuario, this.password);
    peticion.subscribe({
      next: () => this.router.navigate(['/']),
      error: (e: HttpErrorResponse) => { this.error.set(mensajeError(e)); this.enviando.set(false); },
    });
  }
}
