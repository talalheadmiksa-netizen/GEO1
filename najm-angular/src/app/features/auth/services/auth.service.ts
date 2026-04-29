import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { from, map, Observable, switchMap, tap } from 'rxjs';
import { AppConfigService } from '../../../core/services/app-config.service';

export type AppRole = 'Admin' | 'ViewUser';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  userName: string;
  isActive: boolean;
  roles: AppRole[];
}

export interface LoginResponse {
  token: string;
  expiresAtUtc: string;
  user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'auth_user';

  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);
  private readonly router = inject(Router);

  private getBaseUrl(): Observable<string> {
    return from(this.config.load()).pipe(
      map(() => this.config.apiBaseUrl)
    );
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.getBaseUrl().pipe(
      switchMap(baseUrl =>
        this.http.post<LoginResponse>(`${baseUrl}/auth/login`, { email, password })
      ),
      tap(response => this.setSession(response))
    );
  }

  loadCurrentUser(): Observable<AuthUser> {
    return this.getBaseUrl().pipe(
      switchMap(baseUrl =>
        this.http.get<AuthUser>(`${baseUrl}/auth/me`)
      ),
      tap(user => localStorage.setItem(this.USER_KEY, JSON.stringify(user)))
    );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getCurrentUser(): AuthUser | null {
    const raw = localStorage.getItem(this.USER_KEY);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token && !this.isTokenExpired(token);
  }

  hasRole(role: AppRole): boolean {
    return this.getCurrentUser()?.roles?.includes(role) ?? false;
  }

  isAdmin(): boolean {
    return this.hasRole('Admin');
  }

  private setSession(response: LoginResponse): void {
    localStorage.setItem(this.TOKEN_KEY, response.token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(response.user));
  }

  private isTokenExpired(token: string): boolean {
    const payload = this.decodeTokenPayload(token);
    if (!payload?.exp) return false;

    return payload.exp * 1000 <= Date.now();
  }

  private decodeTokenPayload(token: string): { exp?: number } | null {
    try {
      const payload = token.split('.')[1];
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(normalized)))) as { exp?: number };
    } catch {
      return null;
    }
  }
}