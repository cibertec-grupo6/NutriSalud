package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ProtocoloFormulaResponse {
    private Long id;
    private String codigoIndicador;
    private String nombre;
    private String expresion;
    private String unidadResultado;
    private Integer orden;
}