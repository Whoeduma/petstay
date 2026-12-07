import { Injectable } from '@angular/core';
import { Pet } from '../models/pet';

@Injectable({
  providedIn: 'root'
})
export class PetService {
  private readonly chave = 'petstay-pets';

  listarPets(): Pet[] {
    const dados = localStorage.getItem(this.chave);
    return dados ? JSON.parse(dados) : [];
  }

  salvarPets(pets: Pet[]): void {
    localStorage.setItem(this.chave, JSON.stringify(pets));
  }
}