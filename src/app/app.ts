import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MenubarModule } from 'primeng/menubar';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MenubarModule, ToastModule, ConfirmDialogModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly menu: MenuItem[] = [
    { label: 'Produtos', icon: 'pi pi-box', routerLink: '/produtos' },
    { label: 'Vendas', icon: 'pi pi-shopping-cart', routerLink: '/vendas' },
  ];
}
