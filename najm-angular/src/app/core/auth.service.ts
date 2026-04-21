import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly MOCK_EMAIL = 'admin@najm.com';
  private readonly MOCK_PASSWORD = 'admin123';

  login(email: string, password: string): boolean {
    if (email === this.MOCK_EMAIL && password === this.MOCK_PASSWORD) {
      localStorage.setItem(this.TOKEN_KEY, 'mock-auth-token');
      return true;
    }
    return false;
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem(this.TOKEN_KEY);
  }
}
