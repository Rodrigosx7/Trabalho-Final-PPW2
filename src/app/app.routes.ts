import { Routes } from '@angular/router';
import { Produtos } from './pages/produtos/produtos';
import { Vendas } from './pages/vendas/vendas';

export const routes: Routes = [
  { path: '', redirectTo: 'produtos', pathMatch: 'full' },
  { path: 'produtos', component: Produtos, title: 'Produtos | Vendas Web2IF' },
  { path: 'vendas', component: Vendas, title: 'Vendas | Vendas Web2IF' },
  { path: '**', redirectTo: 'produtos' },
];
