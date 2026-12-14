package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pe.com.nutrisalud.api.model.enums.EstadoProtocoloVersion;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ProtocoloVersionResponse {
    private Long id;
    private Long protocoloId;
    private String nombreProtocolo;
    private Integer numeroVersion;
    private EstadoProtocoloVersion estado;
    private LocalDateTime fechaCreacion;
    private LocalDateTime fechaAprobacion;
    private String nombreAprobador;
    private List<ProtocoloMedicionResponse> mediciones;
    private List<ProtocoloFormulaResponse> formulas;
}