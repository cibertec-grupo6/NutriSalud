import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Valida el documento según el tipo seleccionado (DNI o CE/PASAPORTE). */
export function documentoValido(tipoCampo: string, documentoCampo: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const tipo: unknown = control.get(tipoCampo)?.value;
    const documento: unknown = control.get(documentoCampo)?.value;

    if (typeof documento !== 'string' || documento.trim() === '') {
      return null;
    }

    const valor = documento.trim();

    if (tipo === 'DNI') {
      return /^\d{8}$/.test(valor) ? null : { documentoInvalido: 'El DNI debe tener 8 dígitos.' };
    }

    if (tipo === 'CE' || tipo === 'PASAPORTE') {
      return /^[A-Za-z0-9]{6,15}$/.test(valor)
        ? null
        : { documentoInvalido: 'Debe tener entre 6 y 15 caracteres alfanuméricos.' };
    }

    return null;
  };
}
