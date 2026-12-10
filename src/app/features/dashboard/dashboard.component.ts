import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);

  readonly currentUser = this.authService.currentUser;
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly sessionMessage = signal<string | null>(null);

  verifySession(): void {
    this.sessionMessage.set(null);

    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.sessionMessage.set(
          user?.email
            ? `Session verified with /api/auth/me (${user.email})`
            : 'Session verified with /api/auth/me'
        );
      },
      error: (err) => {
        const message =
          err?.error?.error?.message ||
          err?.error?.message ||
          'Could not verify session with /api/auth/me';
        this.sessionMessage.set(message);
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}