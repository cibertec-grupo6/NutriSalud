package pe.com.nutrisalud.api.model.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ProtocoloRequest {

    @NotBlank(message = "El nombre del protocolo es obligatorio")
    private String nombre;

    private String descripcion;
}