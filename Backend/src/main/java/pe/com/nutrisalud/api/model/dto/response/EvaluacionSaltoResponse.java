package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pe.com.nutrisalud.api.model.enums.ClasificacionSalto;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvaluacionSaltoResponse {
    private Long id;
    private Long trabajadorId;
    private String nombreTrabajador;
    private Double alcanceReposoCm;
    private Double alcanceSaltoCm;
    private Double alturaSaltoCm;
    private ClasificacionSalto clasificacionRendimiento;
    private LocalDate fechaEvaluacion;
    private LocalDateTime fechaRegistro;
    private EstadoEvaluacion estado;
    private String tipoEvaluacion; 
    private String nombreEvaluador;
    private String cargoEvaluador;
    private String documentoTrabajador;
    private String razonSocialEmpresa;

    // HU16 CA02: metadatos canónicos del protocolo aplicado.
    private String protocolo;
    private String formula;
    private String unidadResultado;
    
    private Long protocoloVersionId;
    private String nombreProtocolo;
    private Integer numeroVersionProtocolo;
}