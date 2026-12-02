export type TipoDocumento = 'DNI' | 'CE' | 'PASAPORTE';

export interface TrabajadorRequest {
  nombres: string;
  apellidos: string;
  tipoDocumento: TipoDocumento;
  documentoIdentidad: string;
  correo: string;
  cargo: string;
  area: string;
  empresaId: number;
}

export interface TrabajadorResponse extends TrabajadorRequest {
  id: number;
  razonSocialEmpresa: string;
  fechaRegistro: string;
}
