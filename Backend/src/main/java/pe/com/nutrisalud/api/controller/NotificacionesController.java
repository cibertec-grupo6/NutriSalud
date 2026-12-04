package pe.com.nutrisalud.api.controller;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.com.nutrisalud.api.model.dto.response.GestionNotificacionResponse;
import pe.com.nutrisalud.api.service.ConsultaNotificacionesService;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/notificaciones")
public class NotificacionesController {
    private final ConsultaNotificacionesService service;

    @GetMapping("/evaluaciones")
    @PreAuthorize("hasRole('MEDICO')")
    public List<GestionNotificacionResponse> evaluaciones() {
        return service.consultar(true);
    }

    @GetMapping("/auditoria")
    @PreAuthorize("hasRole('ADMIN')")
    public List<GestionNotificacionResponse> auditoria() {
        // Supervision de aprobaciones e intentos, sin mediciones clinicas ni acciones de envio.
        return service.consultar(false);
    }
}
