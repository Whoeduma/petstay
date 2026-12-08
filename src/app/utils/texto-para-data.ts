export function textoParaData(texto: string): Date {
  return new Date(`${texto}T00:00:00`);
}
