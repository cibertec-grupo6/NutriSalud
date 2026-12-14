package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EstadisticasIMCEmpresaDTO {
    private Long empresaId;
    private String nombreEmpresa;

    // Compatibilidad con el contrato anterior.
    private Integer totalEvaluaciones;

    private Double imcPromedio;
    private Double imcMinimo;
    private Double imcMaximo;

    private Map<String, Integer> distribucionClasificacion;

    // HU17/HU18: contexto estadístico explícito.
    private Integer tamanoMuestra;
    private LocalDate periodoInicio;
    private LocalDate periodoFin;
    private Long totalTrabajadores;
    private Long trabajadoresEvaluados;

    // HU16/HU18: metadatos del protocolo aplicado.
    private String protocolo;
    private String formula;
    private String unidadResultado;
}
