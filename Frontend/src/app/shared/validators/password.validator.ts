import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Valida que dos campos de contraseña coincidan. */
export function coincideCon(campo: string, campoConfirmacion: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor: unknown = control.get(campo)?.value;
    const confirmacion: unknown = control.get(campoConfirmacion)?.value;
    return valor === confirmacion ? null : { passwordsNoCoinciden: true };
  };
}
