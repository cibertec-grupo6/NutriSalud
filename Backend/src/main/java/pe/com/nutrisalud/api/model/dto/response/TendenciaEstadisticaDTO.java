package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * HU18: serie temporal lista para gráficos de líneas/barras.
 * Cada punto representa un mes calendario (formato yyyy-MM).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TendenciaEstadisticaDTO {
    private Long empresaId;
    private String nombreEmpresa;

    private String tipo;
    private String protocolo;
    private String formula;
    private String unidadResultado;

    private LocalDate fechaDesde;
    private LocalDate fechaHasta;

    private Long tamanoMuestra;
    private Long totalTrabajadores;
    private Long trabajadoresEvaluados;
    private String mensaje;

    private List<PeriodoTendencia> puntos;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PeriodoTendencia {
        private String periodo; // yyyy-MM
        private Integer tamanoMuestra;
        private Double promedio;
        private Double minimo;
        private Double maximo;
        private Map<String, Integer> distribucion;
    }
}
