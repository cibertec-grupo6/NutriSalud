package pe.com.nutrisalud.api.model.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;

public record GestionNotificacionResponse(
        Long evaluacionId, String tipo, String trabajador, String documento, String empresa,
        String correo, LocalDate fechaEvaluacion, EstadoEvaluacion estado,
        String aprobador, LocalDateTime fechaAprobacion, Map<String, String> mediciones,
        List<NotificacionResultadoResponse> intentos) {}
