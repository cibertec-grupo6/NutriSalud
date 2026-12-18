package pe.com.nutrisalud.api.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.com.nutrisalud.api.model.dto.response.PaginaEventosAuditoriaResponse;
import pe.com.nutrisalud.api.model.dto.response.TipoEventoAuditoriaResponse;
import pe.com.nutrisalud.api.model.enums.CategoriaEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.TipoEventoAuditoria;
import pe.com.nutrisalud.api.service.AuditoriaService;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

/**
 * HU26 - Consulta de actividad de acceso y administración.
 * CA04: solo el rol ADMIN puede consultar; cualquier otro recibe 403.
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/auditoria")
@PreAuthorize("hasRole('ADMIN')")
public class AuditoriaController {

    private final AuditoriaService auditoriaService;

    @GetMapping("/eventos")
    public ResponseEntity<PaginaEventosAuditoriaResponse> consultarEventos(
            @RequestParam(required = false) CategoriaEventoAuditoria categoria,
            @RequestParam(required = false) TipoEventoAuditoria tipo,
            @RequestParam(required = false) String cuenta,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int tamano) {
        return ResponseEntity.ok(auditoriaService.consultar(
                categoria, tipo, cuenta, fechaDesde, fechaHasta, pagina, tamano));
    }

    /** Lista los tipos de evento para llenar el filtro de la pantalla. */
    @GetMapping("/tipos")
    public ResponseEntity<List<TipoEventoAuditoriaResponse>> listarTipos() {
        List<TipoEventoAuditoriaResponse> tipos = Arrays.stream(TipoEventoAuditoria.values())
                .map(t -> TipoEventoAuditoriaResponse.builder()
                        .tipo(t)
                        .descripcion(t.getDescripcion())
                        .categoria(t.getCategoria())
                        .build())
                .toList();
        return ResponseEntity.ok(tipos);
    }
}
