import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './layout/public-layout/public-layout.component';
import { authGuard, noAuthGuard, roleGuard } from './core';

export const APP_ROUTES: Routes = [
  { path: '', redirectTo: 'landing', pathMatch: 'full' },

  { path: 'landing', canActivate: [noAuthGuard], component: PublicLayoutComponent },
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./features/auth/components/login/login.component').then((m) => m.LoginComponent),
  },

  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./features/dashboard/dashboard.module').then((m) => m.DashboardModule),
      },
      {
        path: 'cases',
        loadChildren: () => import('./features/cases/cases.module').then((m) => m.CasesModule),
      },
      {
        path: 'surveyors',
        loadChildren: () =>
          import('./features/surveyors/surveyors.module').then((m) => m.SurveyorModule),
      },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: ['Admin'] },
        loadChildren: () => import('./features/users/users.module').then((m) => m.UsersModule),
      },
      {
        path: 'audit',
        loadChildren: () => import('./features/audit/audit.module').then((m) => m.AuditModule),
      },
      {
        path: 'simulator',
        loadChildren: () =>
          import('./features/simulator/simulator.module').then((m) => m.SimulatorModule),
      },
    ],
  },

  { path: '**', redirectTo: 'login' },
];
