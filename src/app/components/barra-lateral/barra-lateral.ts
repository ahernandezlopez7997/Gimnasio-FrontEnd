import { Component, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface EnlaceMenu {
  nombre: string;
  ruta: string;
}

@Component({
  selector: 'app-barra-lateral',
  imports: [MatButtonModule, RouterLink, RouterLinkActive],
  templateUrl: './barra-lateral.html',
  styleUrl: './barra-lateral.css',
})
export class BarraLateral {
  @Input() enlaces: EnlaceMenu[] = [];
}
