import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../api.service';
import { Auth } from '../auth.service';
import { Mensajes } from '../ui/mensajes';

@Component({
  selector: 'app-cuenta',
  imports: [FormsModule],
  template: `
    <div class="cabecera">
      <div class="identidad">
        <span class="avatar">{{ inicial() }}</span>
        <div><h1>Mi cuenta</h1><p>&#64;{{ auth.usuario()?.username }}</p></div>
      </div>
      <button class="secundario" (click)="auth.logout()">Cerrar sesión</button>
    </div>

    <div class="columnas">
      <section class="tarjeta">
        <header><h2>Tus datos</h2></header>
        <form class="formulario" (ngSubmit)="guardarDatos()" #fd="ngForm">
          <label>Nombre<input name="nombre" [(ngModel)]="datos.nombre" maxlength="100" autocomplete="given-name"></label>
          <label>Email<input name="email" type="email" [(ngModel)]="datos.email" required email autocomplete="email"></label>
          <label>Usuario<input [value]="auth.usuario()?.username" disabled><span class="pequeno">El usuario no se puede cambiar.</span></label>
          <button [disabled]="fd.invalid || fd.pristine">Guardar</button>
        </form>
      </section>

      <section class="tarjeta">
        <header><h2>Contraseña</h2></header>
        <form class="formulario" (ngSubmit)="cambiarPassword()" #fp="ngForm">
          <label>Contraseña actual<input name="actual" type="password" [(ngModel)]="password.actual" required autocomplete="current-password"></label>
          <label>Nueva contraseña<input name="nueva" type="password" [(ngModel)]="password.nueva" required minlength="8" maxlength="72" autocomplete="new-password">
            <span class="pequeno">Mínimo 8 caracteres. Se cerrará la sesión en tus otros dispositivos.</span>
          </label>
          <button [disabled]="fp.invalid">Cambiar contraseña</button>
        </form>
      </section>
    </div>

    <section class="tarjeta peligro">
      <header><h2>Eliminar cuenta</h2></header>
      <div class="formulario">
        <p>Se borran tu cuenta, tus caballos y todo su historial (diario, salud, gastos y concursos). No se puede deshacer.</p>
        @if (!confirmandoBaja()) {
          <button class="borrar" (click)="confirmandoBaja.set(true)">Eliminar mi cuenta</button>
        } @else {
          <label>Escribe tu contraseña para confirmar<input type="password" [(ngModel)]="passwordBaja" autocomplete="current-password"></label>
          <div class="botones">
            <button class="borrar" [disabled]="!passwordBaja" (click)="darseDeBaja()">Eliminar definitivamente</button>
            <button class="secundario" (click)="confirmandoBaja.set(false); passwordBaja = ''">Cancelar</button>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .identidad { display: flex; align-items: center; gap: 16px; }
    .avatar { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--lateral); color: #fff; font-size: 22px; font-weight: 700; }
    input:disabled { background: var(--fondo); color: var(--tenue); }
    .peligro { margin-top: 20px; border-color: #F0CFCC; }
    .peligro p { margin: 0; color: var(--texto-2); }
    .peligro .formulario { max-width: 560px; }
    .borrar { background: var(--concurso); justify-self: start; }
    .borrar:hover { background: #8F1E18; }
    .borrar:disabled:hover { background: var(--concurso); }
    .botones { display: flex; flex-wrap: wrap; gap: 8px; }
  `,
})
export class CuentaPage {
  private api = inject(Api);
  private mensajes = inject(Mensajes);
  readonly auth = inject(Auth);

  datos = { nombre: this.auth.usuario()?.nombre ?? '', email: this.auth.usuario()?.email ?? '' };
  password = { actual: '', nueva: '' };
  passwordBaja = '';
  confirmandoBaja = signal(false);

  inicial() { return (this.auth.usuario()?.nombre || this.auth.usuario()?.username || '?').charAt(0).toUpperCase(); }

  guardarDatos() {
    this.api.actualizarCuenta(this.datos).subscribe(u => {
      this.auth.usuario.set(u);
      this.mensajes.ok('Datos guardados');
    });
  }

  cambiarPassword() {
    this.api.cambiarPassword(this.password.actual, this.password.nueva).subscribe(() => {
      this.password = { actual: '', nueva: '' };
      this.mensajes.ok('Contraseña cambiada');
    });
  }

  darseDeBaja() {
    this.api.borrarCuenta(this.passwordBaja).subscribe(() => {
      this.mensajes.ok('Tu cuenta se ha eliminado');
      this.auth.salir();
    });
  }
}
