import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login';
import { DashboardComponent } from './components/dashboard/dashboard';
import { PersonaComponent } from './components/persona/persona';
import { ArticuloComponent } from './components/articulo/articulo';
import { FacturaComponent } from './components/factura/factura';
import { ServicioAdicionalComponent } from './components/servicio-adicional/servicio-adicional';

import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },

  // RUTA PRINCIPAL DEL SISTEMA (Protegida por AuthGuard)
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'personas', pathMatch: 'full' },
      { path: 'personas', component: PersonaComponent },
      { path: 'inventario', component: ArticuloComponent },
      { path: 'servicios-adicionales', component: ServicioAdicionalComponent },
      { path: 'facturas', component: FacturaComponent }
    ]
  },

  // Cualquier ruta no encontrada redirige al login
  { path: '**', redirectTo: 'login', pathMatch: 'full' }
];
