import { Pet } from '../models/pet';

// Monta o texto exibido nas listas: "Gato" ou "Cão porte M".
export function descreverEspecie(pet: Pet): string {
  if (pet.especie === 'GATO') {
    return 'Gato';
  }
  return `Cão porte ${pet.porte}`;
}
