package pe.com.nutrisalud.api.service;

import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import pe.com.nutrisalud.api.exception.ResourceNotFoundException;
import pe.com.nutrisalud.api.model.entity.EnvioResultadoIMC;
import pe.com.nutrisalud.api.model.entity.EvaluacionIMC;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.EstadoEnvioCorreo;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;
import pe.com.nutrisalud.api.model.enums.Rol;
import pe.com.nutrisalud.api.repository.IEnvioResultadoIMCRepository;
import pe.com.nutrisalud.api.repository.IEvaluacionIMCRepository;
import pe.com.nutrisalud.api.repository.IUsuarioRepository;

import java.time.LocalDateTime;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class EnvioResultadoIMCService {

    private final IEnvioResultadoIMCRepository envioRepo;
    private final IEvaluacionIMCRepository evaluacionRepo;
    private final IUsuarioRepository usuarioRepo;

    public record ReservaEnvio(Long intentoId, String destinatario) {}

    // Registrar el intento antes de realizar el envio SMTP.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public ReservaEnvio iniciarIntento(Long evaluacionId, String correoMedico) {

        EvaluacionIMC evaluacion = evaluacionRepo.buscarPorIdConBloqueo(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Evaluacion IMC no encontrada"));

        Usuario medico = usuarioRepo.findByCorreo(correoMedico)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Medico no encontrado"));

        if (medico.getRol() != Rol.MEDICO) {
            throw new IllegalStateException(
                    "Solo el medico puede enviar resultados.");
        }

        if (evaluacion.getEstado() != EstadoEvaluacion.APROBADO) {
            throw new IllegalStateException(
                    "La evaluacion debe estar APROBADA.");
        }

        boolean existeIntento = envioRepo.existsByEvaluacion_IdAndEstadoIn(
                evaluacionId,
                Set.of(
                        EstadoEnvioCorreo.EN_PROCESO,
                        EstadoEnvioCorreo.ACEPTADO_SMTP,
                        EstadoEnvioCorreo.INDETERMINADO
                )
        );

        if (existeIntento) {
            throw new IllegalStateException(
                    "Existe un intento de envio que impide un nuevo envio.");
        }

        String destinatario = validarDestinatario(
                evaluacion.getTrabajador().getCorreo());

        EnvioResultadoIMC intento = EnvioResultadoIMC.builder()
                .evaluacion(evaluacion)
                .medico(medico)
                .destinatario(destinatario)
                .fechaIntento(LocalDateTime.now())
                .estado(EstadoEnvioCorreo.EN_PROCESO)
                .build();

        intento = envioRepo.save(intento);

        return new ReservaEnvio(intento.getId(), destinatario);
    }

    // Registrar el resultado del intento en una transaccion independiente.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void finalizarIntento(
            Long evaluacionId,
            Long intentoId,
            EstadoEnvioCorreo estado,
            String detalleError) {

        if (estado != EstadoEnvioCorreo.ACEPTADO_SMTP
                && estado != EstadoEnvioCorreo.FALLIDO
                && estado != EstadoEnvioCorreo.INDETERMINADO) {

            throw new IllegalArgumentException(
                    "Estado de finalizacion no valido.");
        }

        EvaluacionIMC evaluacion = evaluacionRepo.buscarPorIdConBloqueo(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Evaluacion IMC no encontrada"));

        EnvioResultadoIMC intento = envioRepo.findById(intentoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Intento de envio no encontrado"));

        if (!intento.getEvaluacion().getId().equals(evaluacionId)) {
            throw new IllegalStateException(
                    "El intento no pertenece a la evaluacion.");
        }

        if (intento.getEstado() != EstadoEnvioCorreo.EN_PROCESO) {
            throw new IllegalStateException(
                    "El intento ya fue finalizado.");
        }

        intento.setEstado(estado);
        intento.setFechaFinalizacion(LocalDateTime.now());

        if (estado == EstadoEnvioCorreo.ACEPTADO_SMTP) {

            if (evaluacion.getEstado() != EstadoEvaluacion.APROBADO) {
                throw new IllegalStateException(
                        "La evaluacion ya no se encuentra aprobada.");
            }

            intento.setDetalleError(null);
            evaluacion.setEstado(EstadoEvaluacion.ENVIADO);
            evaluacionRepo.save(evaluacion);

        } else {
            intento.setDetalleError(detalleError);
        }

        envioRepo.save(intento);
    }

    // Validar que el correo corresponda a una sola direccion.
    private String validarDestinatario(String correo) {

        if (correo == null || correo.isBlank()
                || correo.length() > 254) {

            throw new IllegalArgumentException(
                    "El trabajador no tiene un correo valido.");
        }

        String destinatario = correo.trim();

        try {
            InternetAddress direccion =
                    new InternetAddress(destinatario, true);

            direccion.validate();

            if (!destinatario.equals(direccion.getAddress())
                    || direccion.isGroup()
                    || !destinatario.contains("@")) {

                throw new AddressException("Destinatario no valido");
            }

            return destinatario;

        } catch (AddressException e) {
            throw new IllegalArgumentException(
                    "El correo del trabajador no es valido.");
        }
    }
}