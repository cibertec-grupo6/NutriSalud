package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

/**
 * HU16: evolución individual de un trabajador.
 * Incluye los metadatos canónicos de cada tipo de evaluación para que el
 * consumidor pueda validar que las series son comparables (CA02) y para que
 * informe cuando no existen datos suficientes para graficar una tendencia (CA03).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvolucionTrabajadorDTO {
    private Long trabajadorId;
    private String nombreTrabajador;
    private String documentoIdentidad;
    private Long empresaId;
    private String nombreEmpresa;

    private Integer totalEvaluacionesIMC;
    private Double imcPromedio;
    private Double imcActual; // El más reciente
    private String clasificacionActual;

    private Integer totalEvaluacionesSalto;
    private Double alturaSaltoPromedioCm;
    private Double alturaSaltoActualCm;
    private String clasificacionSaltoActual;

    private List<PuntoEvolucion> evolucionIMC;
    private List<PuntoEvolucion> evolucionSalto;

    private List<String> alertas;

    // Metadatos y validación de comparabilidad por tipo de evaluación (HU16 CA02/CA03).
    private MetadatosEvaluacion metadatosIMC;
    private MetadatosEvaluacion metadatosSalto;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PuntoEvolucion {
        private Long evaluacionId;
        private LocalDate fecha;
        private Double valor;
        private String clasificacion;
        private String estado;
        private String protocolo;
        private String unidadResultado;
        private Boolean comparable;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MetadatosEvaluacion {
        private String tipo;
        private String protocolo;
        private String formula;
        private String unidadResultado;
        private Boolean comparable;
        private String advertenciaCompatibilidad;
        private Boolean suficientesDatos;
        private String mensajeInsuficiente;
        private Integer tamanoMuestra;
    }
}
