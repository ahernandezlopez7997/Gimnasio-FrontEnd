import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { JsonPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { UserRole } from '../../models/user-role';
import { AuthenticatedUser, AuthService } from '../../services/auth.service';
import { GymApiService } from '../../services/gym-api.service';

@Component({
  selector: 'app-home',
  imports: [JsonPipe, RouterLink, MatButtonModule, MatCardModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit, OnDestroy {
  readonly user: AuthenticatedUser | null;
  readonly role = signal<UserRole>('SOCIO');
  readonly aforo = signal<Record<string, unknown> | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  private aforoTimer?: Subscription;

  constructor(private readonly api: GymApiService, private readonly auth: AuthService) {
    this.user = this.auth.currentUser();
    this.role.set(this.user?.role ?? 'SOCIO');
  }

  ngOnInit(): void {
    if (this.role() === 'SOCIO') return;

    this.loadAforo();
    this.aforoTimer = interval(30_000).subscribe(() => this.loadAforo());
  }

  ngOnDestroy(): void {
    this.aforoTimer?.unsubscribe();
  }

  private loadAforo(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getAforo().subscribe({
      next: (result) => this.aforo.set(result),
      error: (error: unknown) => {
        this.error.set(error instanceof HttpErrorResponse
          ? `No se pudo consultar el aforo (${error.status}).`
          : 'No se pudo consultar el aforo.');
        this.loading.set(false);
      },
      complete: () => this.loading.set(false),
    });
  }
}
