import { Component } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthenticatedUser, AuthService } from '../../services/auth.service';
import { UserRole } from '../../models/user-role';
import { BarraLateral, EnlaceMenu } from '../barra-lateral/barra-lateral';
import { BarraSuperior } from '../barra-superior/barra-superior';
import { PiePagina } from '../pie-pagina/pie-pagina';

interface OpcionMenu extends EnlaceMenu {
  roles: UserRole[];
}

const opcionesMenu: OpcionMenu[] = [
  { nombre: 'Inicio', ruta: '/app/inicio', roles: ['ADMIN', 'RECEPCION', 'SOCIO'] },
  { nombre: 'Socios', ruta: '/app/socios', roles: ['ADMIN', 'RECEPCION'] },
  { nombre: 'Accesos', ruta: '/app/accesos', roles: ['ADMIN', 'RECEPCION'] },
  { nombre: 'Cuotas', ruta: '/app/cuotas', roles: ['ADMIN', 'RECEPCION'] },
  { nombre: 'Actividades', ruta: '/app/actividades', roles: ['ADMIN', 'RECEPCION', 'SOCIO'] },
  { nombre: 'Planes', ruta: '/app/planes', roles: ['ADMIN', 'RECEPCION', 'SOCIO'] },
  { nombre: 'Perfil', ruta: '/app/perfil', roles: ['SOCIO'] },
  { nombre: 'Registro', ruta: '/app/registro', roles: ['ADMIN', 'RECEPCION'] },
  { nombre: 'Informes', ruta: '/app/informes', roles: ['ADMIN'] },
];

@Component({
  selector: 'app-formato-pagina',
  imports: [RouterOutlet, BarraLateral, BarraSuperior, PiePagina],
  templateUrl: './formato-pagina.html',
  styleUrl: './formato-pagina.css',
})
export class FormatoPagina {
  readonly usuario: AuthenticatedUser | null;
  readonly enlaces: EnlaceMenu[];

  constructor(private auth: AuthService, private router: Router) {
    this.usuario = this.auth.currentUser();
    this.enlaces = opcionesMenu
      .filter((opcion) => this.usuario && opcion.roles.includes(this.usuario.role))
      .map(({ nombre, ruta }) => ({ nombre, ruta }));
  }

  cerrarSesion(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/inicio');
  }
}
