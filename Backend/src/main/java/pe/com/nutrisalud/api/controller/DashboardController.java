package pe.com.nutrisalud.api.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import pe.com.nutrisalud.api.model.dto.response.*;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;
import pe.com.nutrisalud.api.service.IDashboardService;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/dashboard")
@PreAuthorize("hasRole('MEDICO')")
public class DashboardController {

    private final IDashboardService dashboardService;

    // ------------------------------------------------------------------
    // HU16 - Historial y evolución individual
    // ------------------------------------------------------------------

    @GetMapping("/trabajadores/{trabajadorId}/historial")
    public ResponseEntity<HistorialTrabajadorDTO> obtenerHistorial(@PathVariable Long trabajadorId) {
        return ResponseEntity.ok(dashboardService.obtenerHistorialTrabajador(correoAutenticado(), trabajadorId));
    }

    @GetMapping("/trabajadores/{trabajadorId}/evolucion")
    public ResponseEntity<EvolucionTrabajadorDTO> obtenerEvolucionTrabajador(@PathVariable Long trabajadorId) {
        return ResponseEntity.ok(dashboardService.obtenerEvolucionTrabajador(correoAutenticado(), trabajadorId));
    }

    // ------------------------------------------------------------------
    // HU10/HU17 - Evaluaciones filtradas
    // ------------------------------------------------------------------

    @GetMapping("/evaluaciones")
    public ResponseEntity<Map<String, Object>> obtenerEvaluacionesFiltradas(
            @RequestParam Long empresaId,
            @RequestParam(required = false) Long trabajadorId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) EstadoEvaluacion estado) {
        return ResponseEntity.ok(dashboardService.obtenerEvaluacionesFiltradas(
                correoAutenticado(), empresaId, trabajadorId, fechaDesde, fechaHasta, tipo, estado));
    }

    // ------------------------------------------------------------------
    // HU18 - Resumen consolidado
    // ------------------------------------------------------------------

    @GetMapping("/resumen")
    public ResponseEntity<ResumenDashboardDTO> obtenerResumenGeneral(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta) {
        return ResponseEntity.ok(dashboardService.obtenerResumenGeneral(correoAutenticado(), fechaDesde, fechaHasta));
    }

    // ------------------------------------------------------------------
    // HU17/HU18 - Estadísticas por empresa
    // ------------------------------------------------------------------

    @GetMapping("/estadisticas/imc")
    public ResponseEntity<EstadisticasIMCEmpresaDTO> obtenerEstadisticasIMC(
            @RequestParam Long empresaId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta) {
        return ResponseEntity.ok(dashboardService.obtenerEstadisticasIMCPorEmpresa(
                correoAutenticado(), empresaId, fechaDesde, fechaHasta));
    }

    @GetMapping("/estadisticas/salto")
    public ResponseEntity<EstadisticasSaltoEmpresaDTO> obtenerEstadisticasSalto(
            @RequestParam Long empresaId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta) {
        return ResponseEntity.ok(dashboardService.obtenerEstadisticasSaltoPorEmpresa(
                correoAutenticado(), empresaId, fechaDesde, fechaHasta));
    }

    @GetMapping("/estadisticas/tendencia")
    public ResponseEntity<TendenciaEstadisticaDTO> obtenerTendencia(
            @RequestParam Long empresaId,
            @RequestParam String tipo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta) {
        TipoEvaluacion tipoEvaluacion = TipoEvaluacion.desdeParametro(tipo);
        return ResponseEntity.ok(dashboardService.obtenerTendenciaEstadistica(
                correoAutenticado(), empresaId, tipoEvaluacion, fechaDesde, fechaHasta));
    }

    // ------------------------------------------------------------------
    // HU17 - Catálogos autorizados
    // ------------------------------------------------------------------

    @GetMapping("/empresas")
    public ResponseEntity<List<EmpresaResponse>> listarEmpresasAutorizadas() {
        return ResponseEntity.ok(dashboardService.listarEmpresasAutorizadas(correoAutenticado()));
    }

    @GetMapping("/trabajadores")
    public ResponseEntity<List<TrabajadorResponse>> listarTrabajadoresAutorizados(
            @RequestParam(required = false) Long empresaId) {
        return ResponseEntity.ok(dashboardService.listarTrabajadoresAutorizados(correoAutenticado(), empresaId));
    }

    private String correoAutenticado() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new AccessDeniedException("No se pudo identificar al médico autenticado.");
        }
        return authentication.getName();
    }
}
