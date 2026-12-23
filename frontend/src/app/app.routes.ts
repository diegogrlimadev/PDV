import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title: 'Entrar no caixa',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'vender',
    title: 'Vender',
    loadComponent: () => import('./pages/sell/sell').then((m) => m.Sell),
  },
  {
    path: 'convite',
    title: 'Criar acesso',
    loadComponent: () => import('./pages/accept-invitation/accept-invitation').then((m) => m.AcceptInvitation),
  },
  {
    path: 'equipe',
    title: 'Equipe',
    loadComponent: () => import('./pages/team/team').then((m) => m.Team),
  },
  { path: '**', redirectTo: 'login' },
];
