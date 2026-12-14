package pe.com.nutrisalud.api.model.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProtocoloMedicionRequest {

    @NotBlank(message = "El código de la medición es obligatorio")
    private String codigo;

    @NotBlank(message = "El nombre de la medición es obligatorio")
    private String nombre;

    @NotBlank(message = "La unidad de la medición es obligatoria")
    private String unidad;

    private String tipoDato = "DECIMAL";

    @NotNull(message = "Debe indicar si la medición es obligatoria")
    private Boolean obligatoria = true;

    @NotNull(message = "El orden de la medición es obligatorio")
    private Integer orden;
}