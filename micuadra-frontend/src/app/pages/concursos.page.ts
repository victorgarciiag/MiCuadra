import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Api } from '../api.service';
import { Avatar } from '../ui/avatar.component';
import { Mensajes } from '../ui/mensajes';
import { Caballo, Concurso } from '../models';

@Component({
  selector: 'app-concursos',
  imports: [FormsModule, DatePipe, Avatar],
  template: `
    <div class="cabecera">
      <div><h1>Concursos</h1><p>{{ pasados() ? 'Los que ya habéis hecho' : 'Los próximos a los que vais' }}</p></div>
      <div class="selector" role="tablist">
        <button role="tab" [class.activo]="!pasados()" (click)="verPasados(false)">Próximos</button>
        <button role="tab" [class.activo]="pasados()" (click)="verPasados(true)">Pasados</button>
      </div>
    </div>

    <div class="columnas formulario-lado">
      <section class="tarjeta">
        <ul class="filas">
          @for (k of concursos(); track k.id) {
            <li class="editable" [class.seleccionada]="editando() === k.id" (click)="editar(k)">
              <div class="fecha"><b>{{ k.fechaInicio | date:'d' }}</b><span>{{ k.fechaInicio | date:(pasados() ? 'MMM yy' : 'MMM') }}</span></div>
              <div class="principal">
                <strong>{{ k.nombre }}</strong>
                <span class="tenue pequeno">{{ k.fechaInicio | date:'EEEE' }}@if (k.lugar) {, {{ k.lugar }}}</span>
              </div>
              <span class="caballos">
                @for (c of k.caballos; track c.id) { <mc-avatar [nombre]="c.nombre" [foto]="c.foto" [tam]="26" [attr.title]="c.nombre" /> }
              </span>
            </li>
          } @empty { <li class="vacio">{{ pasados() ? 'Todavía no hay concursos pasados' : 'No hay concursos apuntados' }}</li> }
        </ul>
      </section>

      <section class="tarjeta" id="form-concurso">
        <header>
          <h2>{{ editando() ? 'Editar concurso' : 'Apuntar concurso' }}</h2>
          @if (editando()) { <button type="button" class="secundario cancelar" (click)="cancelar()">Cancelar</button> }
        </header>
        <form class="formulario" (ngSubmit)="guardar()">
          <label>Nombre<input name="nombre" [(ngModel)]="form.nombre" placeholder="CSN 2* Sevilla" required></label>
          <div class="dos">
            <label>Fecha<input type="date" name="fecha" [(ngModel)]="form.fechaInicio"></label>
            <label>Lugar<input name="lugar" [(ngModel)]="form.lugar"></label>
          </div>
          <div class="checks">
            <span class="pequeno tenue">Caballos que van</span>
            @for (c of caballos(); track c.id) {
              <label class="check"><input type="checkbox" [checked]="form.caballoIds.includes(c.id)" (change)="alternar(c.id)"> {{ c.nombre }}</label>
            } @empty { <span class="pequeno tenue">Primero da de alta algún caballo.</span> }
          </div>
          <div class="botones">
            <button [disabled]="!form.nombre || !form.fechaInicio">{{ editando() ? 'Guardar cambios' : 'Apuntar concurso' }}</button>
            @if (editando()) { <button type="button" class="quitar" (click)="borrar()">Borrar</button> }
          </div>
        </form>
      </section>
    </div>
  `,
  styles: `
    .caballos { display: flex; gap: 4px; }
    .checks { display: grid; gap: 8px; }
    .selector { display: inline-flex; padding: 4px; border-radius: 12px; background: var(--papel); border: 1px solid var(--linea); }
    .selector button { background: none; color: var(--tenue); padding: 7px 14px; min-height: 0; }
    .selector button.activo { background: var(--acento); color: #fff; }
    .editable { cursor: pointer; }
    .editable:hover { background: var(--fondo); }
    .editable.seleccionada { background: var(--acento-suave); box-shadow: inset 3px 0 0 var(--acento); }
    .cancelar { padding: 5px 12px; font-size: 13px; }
    .botones { display: flex; align-items: center; gap: 8px; }
    .botones > :first-child { flex: 1; }
    #form-concurso { scroll-margin-top: 80px; }
    @media (max-width: 820px) { .selector { width: 100%; } .selector button { flex: 1; } }
  `,
})
export class ConcursosPage {
  private api = inject(Api);
  private mensajes = inject(Mensajes);
  concursos = signal<Concurso[]>([]);
  caballos = signal<Caballo[]>([]);
  pasados = signal(false);
  editando = signal<number | null>(null);
  form = this.vacio();

  constructor() {
    this.cargar();
    this.api.caballos().subscribe(c => this.caballos.set(c));
  }

  verPasados(pasados: boolean) {
    this.pasados.set(pasados);
    this.cancelar();
    this.cargar();
  }

  alternar(id: number) {
    const ids = this.form.caballoIds;
    this.form.caballoIds = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
  }

  editar(k: Concurso) {
    this.editando.set(k.id);
    this.form = { nombre: k.nombre, lugar: k.lugar ?? '', fechaInicio: k.fechaInicio, caballoIds: k.caballos.map(c => c.id) };
    setTimeout(() => document.getElementById('form-concurso')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  cancelar() {
    this.editando.set(null);
    this.form = this.vacio();
  }

  guardar() {
    const id = this.editando();
    (id ? this.api.actualizarConcurso(id, this.form) : this.api.crearConcurso(this.form)).subscribe(() => {
      this.mensajes.ok(id ? 'Concurso actualizado' : 'Concurso apuntado');
      this.cancelar();
      this.cargar();
    });
  }

  borrar() {
    const id = this.editando();
    if (!id || !confirm(`¿Borrar ${this.form.nombre}?`)) return;
    this.api.borrarConcurso(id).subscribe(() => {
      this.mensajes.ok('Concurso borrado');
      this.cancelar();
      this.cargar();
    });
  }

  private cargar() { this.api.concursos(this.pasados()).subscribe(k => this.concursos.set(k)); }
  private vacio() { return { nombre: '', lugar: '', fechaInicio: '', caballoIds: [] as number[] }; }
}
