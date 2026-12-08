import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Validador de FormGroup: a data de saída deve ser depois da data de entrada.
export const periodoReservaValidator: ValidatorFn = (form: AbstractControl): ValidationErrors | null => {
  const dataEntrada: Date | null = form.get('dataEntrada')?.value;
  const dataSaida: Date | null = form.get('dataSaida')?.value;

  if (!dataEntrada || !dataSaida) {
    return null;
  }

  return dataSaida.getTime() > dataEntrada.getTime() ? null : { saidaAntesDaEntrada: true };
};
