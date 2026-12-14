package pe.com.nutrisalud.api.model.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProtocoloFormulaRequest {

    @NotBlank(message = "El código del indicador es obligatorio")
    private String codigoIndicador;

    @NotBlank(message = "El nombre de la fórmula es obligatorio")
    private String nombre;

    @NotBlank(message = "La expresión de cálculo es obligatoria")
    private String expresion;

    @NotBlank(message = "La unidad del resultado es obligatoria")
    private String unidadResultado;

    @NotNull(message = "El orden de la fórmula es obligatorio")
    private Integer orden;
}