package pe.com.nutrisalud.api.model.dto.response;
import java.time.LocalDateTime;
import pe.com.nutrisalud.api.model.enums.EstadoNotificacion;
public record NotificacionResultadoResponse(Long id, String destinatario, LocalDateTime fechaIntento,
        String estado, String error, String nombreSolicitante) {
    public NotificacionResultadoResponse(Long id, String destinatario, LocalDateTime fechaIntento,
            EstadoNotificacion estado, String error, String nombreSolicitante) {
        this(id, destinatario, fechaIntento, estado.name(), error, nombreSolicitante);
    }
}
