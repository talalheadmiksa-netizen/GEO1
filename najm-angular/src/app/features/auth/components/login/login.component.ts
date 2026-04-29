import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslatePipe } from '../../../../shared';
import { LanguageService } from '../../../../core';
import { AuthService } from '../../services/auth.service';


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
  private readonly  auth: AuthService = inject(AuthService);
  private readonly router: Router = inject(Router);

 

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

    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.loading = false;
        this.error = this.ls.instant('login.errorInvalid');
      }
    });
  }
}
