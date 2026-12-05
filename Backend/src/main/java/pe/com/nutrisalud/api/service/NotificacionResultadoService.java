package pe.com.nutrisalud.api.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Supplier;
import jakarta.mail.internet.InternetAddress;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.com.nutrisalud.api.model.entity.*;
import pe.com.nutrisalud.api.model.enums.EstadoNotificacion;
import pe.com.nutrisalud.api.model.dto.response.NotificacionResultadoResponse;
import pe.com.nutrisalud.api.repository.INotificacionResultadoRepository;

@Service
@RequiredArgsConstructor
public class NotificacionResultadoService {
    private final INotificacionResultadoRepository repository;
    private final EmailService emailService;

    @Transactional(readOnly = true)
    public List<NotificacionResultadoResponse> historial(String tipo, Long id) {
        return repository.findByTipoEvaluacionAndEvaluacionIdOrderByIdDesc(tipo, id).stream()
                .map(n -> new NotificacionResultadoResponse(n.getId(), n.getDestinatario(), n.getFechaIntento(),
                        n.getEstado(), n.getError(),
                        n.getSolicitante().getNombres() + " " + n.getSolicitante().getApellidos()))
                .toList();
    }

    // Se invoca dentro de la transaccion que bloquea la evaluacion para impedir envios simultaneos.
    public void enviar(String tipo, Long id, Trabajador trabajador, Usuario medico,
                       String asunto, String cuerpo, String archivo, Supplier<byte[]> generarPdf) {
        var anteriores = repository.findByTipoEvaluacionAndEvaluacionIdOrderByIdDesc(tipo, id);
        if (!anteriores.isEmpty() && anteriores.get(0).getEstado() == EstadoNotificacion.ENVIADO) {
            throw new IllegalStateException("El resultado ya fue enviado. Solo se permite reintentar un envio fallido.");
        }
        var intento = NotificacionResultado.builder().tipoEvaluacion(tipo).evaluacionId(id)
                .destinatario(trabajador.getCorreo() == null ? "" : trabajador.getCorreo())
                .fechaIntento(LocalDateTime.now()).solicitante(medico).build();
        try {
            var direccion = new InternetAddress(intento.getDestinatario(), true);
            direccion.validate();
            if (!direccion.getAddress().equals(intento.getDestinatario()) || !direccion.getAddress().contains("@")) {
                throw new IllegalArgumentException("Correo invalido");
            }
            byte[] pdf = generarPdf.get();
            if (pdf == null || pdf.length == 0) {
                throw new IllegalStateException("PDF vacio");
            }
            emailService.enviarCorreoConPDF(intento.getDestinatario(), asunto, cuerpo, archivo, pdf);
            intento.setEstado(EstadoNotificacion.ENVIADO);
        } catch (Exception ex) {
            intento.setEstado(EstadoNotificacion.FALLIDO);
            // Mensaje estable: no persistir credenciales ni respuestas privadas del servidor SMTP.
            intento.setError("No se pudo enviar el resultado. Verifique el correo y el servicio de envio antes de reintentar.");
        }
        repository.saveAndFlush(intento);
    }
}
