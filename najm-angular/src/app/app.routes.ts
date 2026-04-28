import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './layout/public-layout/public-layout.component';
import { authGuard, noAuthGuard } from './core/auth.guard';
import { roleGuard } from './core/role.guard';

export const APP_ROUTES: Routes = [
  { path: '', redirectTo: 'landing', pathMatch: 'full' },

  { path: 'landing', canActivate: [noAuthGuard], component: PublicLayoutComponent },
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component')
        .then(m => m.LoginComponent)
  },

  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./features/dashboard/dashboard.module')
            .then(m => m.DashboardModule)
      },
      {
        path: 'cases',
        loadChildren: () =>
          import('./features/cases/cases.module')
            .then(m => m.CasesModule)
      },
      {
        path: 'surveyors',
        loadChildren: () =>
          import('./features/surveyors/surveyors.module')
            .then(m => m.SurveyorModule)
      },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: ['Admin'] },
        loadChildren: () =>
          import('./features/users/users.module')
            .then(m => m.UsersModule)
      },
      {
        path: 'audit',
        loadChildren: () =>
          import('./features/audit/audit.module')
            .then(m => m.AuditModule)
      }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
