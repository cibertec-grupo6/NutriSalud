export interface EmpresaRequest {
  razonSocial: string;
  ruc: string;
  sector: string;
  direccion: string;
  correoContacto: string;
  telefono: string;
}

export interface EmpresaResponse extends EmpresaRequest {
  id: number;
  fechaRegistro: string;
}
