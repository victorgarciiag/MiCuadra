import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { catchError, map, of, tap, throwError } from 'rxjs';

export interface Usuario { id: number; username: string; email: string; nombre?: string; }

/** Sesión con cookie HttpOnly: el frontend solo sabe quién es el usuario, nunca maneja tokens. */
@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly usuario = signal<Usuario | null>(null);
  readonly conectado = computed(() => this.usuario() !== null);

  /** Al arrancar: ¿hay sesión? (de paso, el backend deja la cookie XSRF-TOKEN para el CSRF) */
  cargar() {
    return this.http.get<Usuario>('/api/auth/yo').pipe(
      tap(u => this.usuario.set(u)),
      map(() => true),
      catchError(() => { this.usuario.set(null); return of(false); }),
    );
  }

  /** usuario: nombre de usuario (o el email) */
  login(usuario: string, password: string) {
    return this.http.post<Usuario>('/api/auth/login', { usuario, password }).pipe(tap(u => this.usuario.set(u)));
  }

  registro(datos: { nombre: string; username: string; email: string; password: string }) {
    return this.http.post<Usuario>('/api/auth/registro', datos).pipe(tap(u => this.usuario.set(u)));
  }

  logout() {
    this.http.post('/api/auth/logout', {}).subscribe({ complete: () => this.salir(), error: () => this.salir() });
  }

  /** Sin sesión: a la pantalla de login (y se pide una cookie CSRF nueva) */
  salir() {
    this.usuario.set(null);
    this.router.navigate(['/login']);
    this.cargar().subscribe();
  }
}

/** Mensaje legible de un error de la API */
export const mensajeError = (e: HttpErrorResponse) =>
  e.status === 0 ? 'No hay conexión con el servidor' : e.error?.detail ?? 'Algo ha fallado, inténtalo de nuevo';

export const soloConectado: CanMatchFn = () => inject(Auth).conectado() || inject(Router).createUrlTree(['/login']);
export const soloInvitado: CanMatchFn = () => !inject(Auth).conectado() || inject(Router).createUrlTree(['/']);

/** Si la sesión caduca a mitad de uso, vuelve al login */
export const sesionCaducada: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401 && !req.url.startsWith('/api/auth/') && auth.conectado()) auth.salir();
    return throwError(() => e);
  }));
};
