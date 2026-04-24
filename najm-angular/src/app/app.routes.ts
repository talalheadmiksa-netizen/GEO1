import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './layout/public-layout/public-layout.component';
import { authGuard, noAuthGuard } from './core/auth.guard';

export const APP_ROUTES: Routes = [
  { path: '', redirectTo: 'landing', pathMatch: 'full' },

  // Public routes
  { path: 'landing', canActivate: [noAuthGuard], component: PublicLayoutComponent },
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component')
        .then(m => m.LoginComponent)
  },

  // Protected routes
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./modules/dashboard/dashboard.module')
            .then(m => m.DashboardModule)
      },
      {
        path: 'cases',
        loadChildren: () =>
          import('./modules/cases/cases.module')
            .then(m => m.CasesModule)
      },
      {
        path: 'surveyors',
        loadChildren: () =>
          import('./modules/surveyors/surveyors.module')
            .then(m => m.SurveyorModule)
      },
    ]
  },

  { path: '**', redirectTo: 'login' }
];
