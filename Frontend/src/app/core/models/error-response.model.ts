/** Formato estándar de error del backend Spring Boot. */
export interface ErrorResponseDTO {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  details?: Record<string, string> | string[] | null;
}
