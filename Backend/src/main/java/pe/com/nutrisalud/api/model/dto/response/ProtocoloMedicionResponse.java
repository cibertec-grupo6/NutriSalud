package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ProtocoloMedicionResponse {
    private Long id;
    private String codigo;
    private String nombre;
    private String unidad;
    private String tipoDato;
    private Boolean obligatoria;
    private Integer orden;
}