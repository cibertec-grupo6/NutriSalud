package pe.com.nutrisalud.api.service;

import pe.com.nutrisalud.api.model.dto.response.*;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface IDashboardService {

    HistorialTrabajadorDTO obtenerHistorialTrabajador(String correoMedico, Long trabajadorId);

    // HU10: Filtros para el dashboard (Retorna un mapa con listas de IMC y Salto filtradas)
    Map<String, Object> obtenerEvaluacionesFiltradas(String correoMedico, Long empresaId, Long trabajadorId,
            LocalDate fechaDesde, LocalDate fechaHasta, String tipo, EstadoEvaluacion estado);

    // HU18: indicadores consolidados y acotados a las empresas autorizadas.
    ResumenDashboardDTO obtenerResumenGeneral(String correoMedico, LocalDate fechaDesde, LocalDate fechaHasta);

    // HU17/HU18: estadísticas de una empresa concreta.
    EstadisticasIMCEmpresaDTO obtenerEstadisticasIMCPorEmpresa(String correoMedico, Long empresaId,
            LocalDate fechaDesde, LocalDate fechaHasta);

    EstadisticasSaltoEmpresaDTO obtenerEstadisticasSaltoPorEmpresa(String correoMedico, Long empresaId,
            LocalDate fechaDesde, LocalDate fechaHasta);

    // HU16: evolución individual.
    EvolucionTrabajadorDTO obtenerEvolucionTrabajador(String correoMedico, Long trabajadorId);

    // HU17: catálogos acotados al médico autenticado.
    List<EmpresaResponse> listarEmpresasAutorizadas(String correoMedico);

    List<TrabajadorResponse> listarTrabajadoresAutorizados(String correoMedico, Long empresaId);

    // HU18: serie temporal para gráficos.
    TendenciaEstadisticaDTO obtenerTendenciaEstadistica(String correoMedico, Long empresaId,
            TipoEvaluacion tipo, LocalDate fechaDesde, LocalDate fechaHasta);
}
