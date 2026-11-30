import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { routes } from './app.routes';
import { Auth, sesionCaducada } from './auth.service';
import { erroresApi } from './ui/mensajes';

registerLocaleData(localeEs);

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    // CSRF: lee la cookie XSRF-TOKEN y la manda en X-XSRF-TOKEN (lo que espera Spring Security)
    provideHttpClient(withInterceptors([sesionCaducada, erroresApi]), withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' })),
    // Antes de pintar nada, saber si hay sesión (los guards de las rutas dependen de ello)
    provideAppInitializer(() => inject(Auth).cargar()),
    { provide: LOCALE_ID, useValue: 'es' },
  ],
};
