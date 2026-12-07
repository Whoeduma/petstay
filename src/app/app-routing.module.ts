import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { PetsComponent } from './pages/pets/pets.component'; 
import { ReservasComponent } from './pages/reservas/reservas.component';

const routes: Routes = [
  { path: 'reservas', component: ReservasComponent },
  { path: 'pets', component: PetsComponent },
  { path: '', redirectTo: 'reservas', pathMatch: 'full' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
