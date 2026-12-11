import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './guards/auth.guard';
import { UserRole } from './models/user-role';

// Variables para las distintas opciones de roles
const staffRoles: UserRole[] = ['ADMIN', 'RECEPCION'];
const allRoles: UserRole[] = ['ADMIN', 'RECEPCION', 'SOCIO'];
const memberRoles: UserRole[] = ['SOCIO'];
const adminRoles: UserRole[] = ['ADMIN'];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'inicio', loadComponent: () => import('./pages/welcome/welcome').then((m) => m.Welcome) },
  { path: 'login', loadComponent: () => import('./pages/login/login').then((m) => m.Login) },
  {
    path: 'app',
    canActivateChild: [authGuard, roleGuard],
    loadComponent: () => import('./components/formato-pagina/formato-pagina').then((m) => m.FormatoPagina),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () => import('./pages/home/home').then((m) => m.Home),
        data: { roles: allRoles },
      },
      {
        path: 'socios',
        loadComponent: () => import('./pages/socios/socios').then((m) => m.Socios),
        data: { roles: staffRoles },
      },
      {
        path: 'accesos',
        loadComponent: () => import('./pages/acceso/acceso').then((m) => m.Acceso),
        data: { roles: staffRoles },
      },
      {
        path: 'cuotas',
        loadComponent: () => import('./pages/cuotas/cuotas').then((m) => m.Cuotas),
        data: { roles: staffRoles },
      },
      {
        path: 'actividades',
        loadComponent: () => import('./pages/actividades/actividades').then((m) => m.Actividades),
        data: { public: true },
      },
      {
        path: 'planes',
        loadComponent: () => import('./pages/planes/planes').then((m) => m.Planes),
        data: { public: true },
      },
      {
        path: 'perfil',
        loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil),
        data: { roles: memberRoles },
      },
      {
        path: 'informes',
        loadComponent: () => import('./pages/informes/informes').then((m) => m.Informes),
        data: { roles: adminRoles },
      },
      {
        path: 'registro',
        loadComponent: () => import('./pages/registro/registro').then((m) => m.Registro),
        data: { roles: staffRoles },
      },
      { path: 'registro-personal', pathMatch: 'full', redirectTo: 'registro' },
      { path: '**', redirectTo: 'inicio' },
    ],
  },
  { path: '**', redirectTo: 'inicio' },
];
