import { Routes } from '@angular/router';
import { environment } from '../environments/environment';
import { Explorer } from './features/explorer/explorer';

export const routes: Routes = [
  { path: '', component: Explorer, title: 'Derik Thabede — Portfolio' },
  // Hidden owner login: no link anywhere. Ctrl + Shift + L also opens it.
  { path: environment.adminPath, loadComponent: () => import('./features/admin/login').then(m => m.Login), title: 'Owner login' },
  { path: '**', redirectTo: '' }
];