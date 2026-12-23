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
    loadComponent: () => import('./pages/vender/vender').then((m) => m.Vender),
  },
  {
    path: 'convite',
    title: 'Criar acesso',
    loadComponent: () => import('./pages/convite/convite').then((m) => m.Convite),
  },
  {
    path: 'equipe',
    title: 'Equipe',
    loadComponent: () => import('./pages/equipe/equipe').then((m) => m.Equipe),
  },
  { path: '**', redirectTo: 'login' },
];
