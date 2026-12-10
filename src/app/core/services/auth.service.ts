import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, map } from 'rxjs';
import { environment } from '../../../environments/environment';

// Interfaces matching backend DTOs
export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role?: string;
  age?: number | null;
  isActive: boolean;
  createdAt: string;
}

export type User = AdminUser;

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  age?: number;
}

export interface AuthResponse {
  token: string;
  user: AdminUser;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  // === SIGNALS (Reactive State) ===
  private readonly currentUserSignal = signal<AdminUser | null>(this.getStoredUser());
  private readonly tokenSignal = signal<string | null>(this.getStoredToken());
  private readonly loadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);

  // === COMPUTED SIGNALS (Derived State) ===
  readonly isLoggedIn = computed(() => !!this.tokenSignal() && !!this.currentUserSignal());
  readonly currentUser = computed(() => this.currentUserSignal());
  readonly currentToken = computed(() => this.tokenSignal());
  readonly isLoading = computed(() => this.loadingSignal());
  readonly error = computed(() => this.errorSignal());

  // === METHODS ===

  login(credentials: LoginRequest): Observable<AuthResponse> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/auth/login`, credentials)
      .pipe(
        tap({
          next: (response) => {
            if (response.success && response.data) {
              this.handleLoginSuccess(response.data);
            }
          },
          error: (error) => {
            this.loadingSignal.set(false);
            this.errorSignal.set(
              error.error?.error?.message || 'Login failed'
            );
          },
        }),
        map((response) => {
          this.loadingSignal.set(false);
          return response.data!;
        })
      );
  }

  register(data: RegisterRequest): Observable<{ message: string }> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http
      .post<ApiResponse<{ message: string; userId: number }>>(
        `${this.apiUrl}/auth/register`,
        data
      )
      .pipe(
        tap({
          error: (error) => {
            this.loadingSignal.set(false);
            this.errorSignal.set(
              error.error?.error?.message || 'Registration failed'
            );
          },
        }),
        map((response) => {
          this.loadingSignal.set(false);
          return {
            message: response.data?.message || 'Registration successful',
          };
        })
      );
  }

  verifyEmail(token: string): Observable<{ message: string }> {
    return this.http
      .get<ApiResponse<null>>(`${this.apiUrl}/auth/verify-email?token=${token}`)
      .pipe(
        map((response) => ({
          message: response.message || 'Email verified successfully',
        }))
      );
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http
      .post<ApiResponse<null>>(`${this.apiUrl}/auth/forgot-password`, { email })
      .pipe(
        map((response) => ({
          message: response.message || 'Reset link sent',
        }))
      );
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.http
      .post<ApiResponse<null>>(`${this.apiUrl}/auth/reset-password`, {
        token,
        newPassword,
      })
      .pipe(
        map((response) => ({
          message: response.message || 'Password reset successful',
        }))
      );
  }

  getCurrentUser(): Observable<AdminUser> {
    return this.http
      .get<ApiResponse<AdminUser>>(`${this.apiUrl}/auth/me`)
      .pipe(map((response) => response.data!));
  }

  logout(): void {
    this.currentUserSignal.set(null);
    this.tokenSignal.set(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('current_user');
    this.router.navigate(['/auth/login']);
  }

  clearError(): void {
    this.errorSignal.set(null);
  }

  // === PRIVATE HELPERS ===

  private handleLoginSuccess(authData: AuthResponse): void {
    this.tokenSignal.set(authData.token);
    this.currentUserSignal.set(authData.user);
    localStorage.setItem('auth_token', authData.token);
    localStorage.setItem('current_user', JSON.stringify(authData.user));
  }

  private getStoredToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  private getStoredUser(): AdminUser | null {
    const stored = localStorage.getItem('current_user');
    return stored ? (JSON.parse(stored) as AdminUser) : null;
  }
}