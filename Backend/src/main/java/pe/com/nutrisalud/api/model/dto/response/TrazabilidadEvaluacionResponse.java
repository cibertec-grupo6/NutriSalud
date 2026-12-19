package pe.com.nutrisalud.api.model.dto.response;

import java.util.List;

public record TrazabilidadEvaluacionResponse(
    Long evaluacionId,
    String tipoEvaluacion,
    String trabajador,
    List<EventoTrazabilidadResponse> eventos
) {
}