import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Component, Injectable, inject, signal } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { mensajeError } from '../auth.service';

export interface Mensaje { id: number; texto: string; tipo: 'ok' | 'error'; }

/** Avisos breves abajo de la pantalla ("Guardado", "No hay conexión"...) */
@Injectable({ providedIn: 'root' })
export class Mensajes {
  readonly lista = signal<Mensaje[]>([]);
  private siguiente = 0;

  ok(texto: string) { this.mostrar(texto, 'ok'); }
  error(texto: string) { this.mostrar(texto, 'error'); }

  quitar(id: number) { this.lista.update(l => l.filter(m => m.id !== id)); }

  private mostrar(texto: string, tipo: Mensaje['tipo']) {
    const id = ++this.siguiente;
    this.lista.update(l => [...l.slice(-2), { id, texto, tipo }]);
    setTimeout(() => this.quitar(id), tipo === 'error' ? 6000 : 3000);
  }
}

/** Cualquier error de la API se le enseña al usuario (salvo los que ya gestiona la pantalla de acceso) */
export const erroresApi: HttpInterceptorFn = (req, next) => {
  const mensajes = inject(Mensajes);
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status !== 401 && !req.url.startsWith('/api/auth/')) mensajes.error(mensajeError(e));
    return throwError(() => e);
  }));
};

@Component({
  selector: 'mc-mensajes',
  template: `
    @for (m of mensajes.lista(); track m.id) {
      <div class="mensaje" [class.error]="m.tipo === 'error'" role="status" (click)="mensajes.quitar(m.id)">
        <span class="punto"></span>{{ m.texto }}
      </div>
    }
  `,
  styles: `
    :host { position: fixed; z-index: 100; left: 50%; bottom: 24px; transform: translateX(-50%); display: grid; gap: 8px; width: min(420px, calc(100vw - 32px)); pointer-events: none; }
    .mensaje {
      pointer-events: auto; display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 12px; cursor: pointer;
      background: var(--texto); color: #fff; font-size: 14px; font-weight: 500; box-shadow: 0 10px 30px rgba(0,0,0,.18);
      animation: entrar .2s ease-out;
    }
    .punto { flex: none; width: 8px; height: 8px; border-radius: 50%; background: #7BC496; }
    .error .punto { background: #F08C8C; }
    @keyframes entrar { from { opacity: 0; transform: translateY(8px); } }
    @media (max-width: 820px) { :host { bottom: calc(84px + env(safe-area-inset-bottom)); } }
  `,
})
export class MensajesComponent {
  readonly mensajes = inject(Mensajes);
}
