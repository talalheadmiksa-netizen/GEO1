import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { LanguageService } from '../../../core/language.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  private readonly ls = inject(LanguageService);

  constructor(private auth: AuthService, private router: Router) { }

  goHome() {
    this.router.navigate(['/landing']);
  }

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.error = this.ls.instant('login.errorRequired');
      return;
    }
    this.error = '';
    this.loading = true;

    setTimeout(() => {
      const success = this.auth.login(this.email, this.password);
      if (success) {
        this.router.navigate(['/dashboard']);
      } else {
        this.error = this.ls.instant('login.errorInvalid');
      }
      this.loading = false;
    }, 600);
  }
}
