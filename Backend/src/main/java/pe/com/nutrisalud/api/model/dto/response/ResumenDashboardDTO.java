package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * HU18: indicadores consolidados del dashboard.
 * Todos los contadores están estrictamente acotados a las empresas autorizadas
 * al médico autenticado y, opcionalmente, al periodo solicitado.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResumenDashboardDTO {
    // Tarjetas de resumen (las que van arriba del dashboard)
    private Long totalTrabajadores;
    private Long trabajadoresEvaluados;
    private Long totalEmpresas;
    private Long evaluacionesPendientes;
    private Long evaluacionesAprobadas;
    private Long evaluacionesEnviadas;
    private Long evaluacionesHoy;

    // Contexto estadístico explícito.
    private Long tamanoMuestra;
    private LocalDate periodoInicio;
    private LocalDate periodoFin;
}
