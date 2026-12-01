import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { AuthenticatedUser } from '../../services/auth.service';

@Component({
  selector: 'app-barra-superior',
  imports: [MatButtonModule],
  templateUrl: './barra-superior.html',
  styleUrl: './barra-superior.css',
})
export class BarraSuperior {
  @Input() usuario: AuthenticatedUser | null = null;
  @Output() cerrarSesion = new EventEmitter<void>();
}
