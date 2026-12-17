package pe.com.nutrisalud.api.model.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class EvaluacionSaltoRequest {

    @NotNull(message = "El ID del trabajador es obligatorio")
    private Long trabajadorId;

    @NotNull(message = "El alcance en reposo es obligatorio")
    @DecimalMin(value = "100.0", message = "Ingresa el alcance en centímetros (ej. 220). El valor mínimo es 100.0 cm")
    @DecimalMax(value = "280.0", message = "El alcance en reposo no puede superar los 280.0 cm")
    private Double alcanceReposoCm;

    @NotNull(message = "El alcance con salto es obligatorio")
    @DecimalMin(value = "100.0", message = "Ingresa el alcance en centímetros (ej. 260). El valor mínimo es 100.0 cm")
    @DecimalMax(value = "380.0", message = "El alcance con salto no puede superar los 380.0 cm")
    private Double alcanceSaltoCm;
    
    private Long protocoloVersionId; // opcional: si se envía, debe estar APROBADO
    
    @NotBlank(message = "El motivo de la corrección es obligatorio")
    private String motivo;
}