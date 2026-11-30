import { Routes } from '@angular/router';
import { soloConectado, soloInvitado } from './auth.service';
import { AccesoPage } from './pages/acceso.page';
import { InicioPage } from './pages/inicio.page';
import { CaballosPage } from './pages/caballos.page';
import { CaballoPage } from './pages/caballo.page';
import { ConcursosPage } from './pages/concursos.page';
import { GastosPage } from './pages/gastos.page';
import { CuentaPage } from './pages/cuenta.page';

export const routes: Routes = [
  { path: 'login', component: AccesoPage, canMatch: [soloInvitado], title: 'Entrar · MiCuadra' },
  { path: 'registro', component: AccesoPage, canMatch: [soloInvitado], data: { modo: 'registro' }, title: 'Crear cuenta · MiCuadra' },
  {
    path: '', canMatch: [soloConectado], children: [
      { path: '', component: InicioPage, title: 'MiCuadra' },
      { path: 'caballos', component: CaballosPage, title: 'Caballos · MiCuadra' },
      { path: 'caballos/:id', component: CaballoPage, title: 'Caballo · MiCuadra' },
      { path: 'concursos', component: ConcursosPage, title: 'Concursos · MiCuadra' },
      { path: 'gastos', component: GastosPage, title: 'Gastos · MiCuadra' },
      { path: 'cuenta', component: CuentaPage, title: 'Mi cuenta · MiCuadra' },
    ],
  },
  { path: '**', redirectTo: '' },
];
