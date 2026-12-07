import { Injectable } from '@angular/core';
import { Reserva } from '../models/reserva';

@Injectable({
  providedIn: 'root'
})
export class ReservaService {
  private readonly chave = 'petstay-reservas';

  listarReservas(): Reserva[] {
    const dados = localStorage.getItem(this.chave);
    return dados ? JSON.parse(dados) : [];
  }

  salvarReservas(reservas: Reserva[]): void {
    localStorage.setItem(this.chave, JSON.stringify(reservas));
  }
}