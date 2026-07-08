import { Routes } from '@angular/router';
import { adminGuard } from './core/auth/admin.guard';
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard'
  },
  {
    path: 'members',
    loadComponent: () =>
      import('./pages/members/members.component').then((m) => m.MembersComponent)
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent)
  },
  {
    path: 'gat-nayaks',
    loadComponent: () =>
      import('./pages/gat-nayaks/gat-nayaks.component').then((m) => m.GatNayaksComponent)
  },
  {
    path: 'bastis',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/bastis/bastis.component').then((m) => m.BastisComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'members/new',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/add-member/add-member.component').then((m) => m.AddMemberComponent)
  },
  {
    path: 'members/:id/edit',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/member-form/member-form.component').then((m) => m.MemberFormComponent)
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
