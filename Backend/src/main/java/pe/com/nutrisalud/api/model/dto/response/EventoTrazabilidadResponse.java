package pe.com.nutrisalud.api.model.dto.response;

import java.time.LocalDateTime;
import java.util.Map;

public record EventoTrazabilidadResponse(
    String tipoEvento,
    LocalDateTime fechaHora,
    String responsable,
    String motivo,
    Map<String, Object> valoresAnteriores,
    Map<String, Object> valoresNuevos
) {
}