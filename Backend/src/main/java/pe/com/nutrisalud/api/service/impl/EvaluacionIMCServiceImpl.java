package pe.com.nutrisalud.api.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.com.nutrisalud.api.exception.ResourceNotFoundException;
import pe.com.nutrisalud.api.model.dto.request.EvaluacionIMCRequest;
import pe.com.nutrisalud.api.model.dto.response.EvaluacionIMCResponse;
import pe.com.nutrisalud.api.model.entity.EvaluacionIMC;
import pe.com.nutrisalud.api.model.entity.Trabajador;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.ClasificacionIMC;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;
import pe.com.nutrisalud.api.model.enums.Rol;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;
import pe.com.nutrisalud.api.repository.IEvaluacionIMCRepository;
import pe.com.nutrisalud.api.repository.ITrabajadorRepository;
import pe.com.nutrisalud.api.repository.IUsuarioRepository;
import pe.com.nutrisalud.api.service.CorreccionAuditoriaService;
import pe.com.nutrisalud.api.service.EmailService;
import pe.com.nutrisalud.api.service.IEvaluacionIMCService;
import pe.com.nutrisalud.api.util.IMCCalculator;
import pe.com.nutrisalud.api.service.EnvioResultadoIMCService;
import pe.com.nutrisalud.api.model.enums.EstadoEnvioCorreo;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.MailParseException;
import org.springframework.mail.MailSendException;
import org.springframework.web.util.HtmlUtils;
import pe.com.nutrisalud.api.util.PdfGeneratorService;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class EvaluacionIMCServiceImpl implements IEvaluacionIMCService {

    private final IEvaluacionIMCRepository evaluacionIMCRepo;
    private final ITrabajadorRepository trabajadorRepo;
    private final IUsuarioRepository usuarioRepo;
    private final PdfGeneratorService pdfGeneratorService;
    private final EmailService emailService;
    private final EnvioResultadoIMCService envioResultadoIMCService;
    private final PlatformTransactionManager transactionManager;
    private final CorreccionAuditoriaService correccionAuditoriaService;
    
    @Override
    public EvaluacionIMCResponse registrarYCalcularIMC(EvaluacionIMCRequest evaluacionIMCRequest, String correoEvaluador) {
        // Validar si el trabjador existe
        Trabajador trabajador =  trabajadorRepo.findById(evaluacionIMCRequest.getTrabajadorId())
                .orElseThrow(() -> new ResourceNotFoundException("Trabajador no encontrado con Id: " + evaluacionIMCRequest.getTrabajadorId()));

        // Validar que el evaluador (usuario logueado) exista
        Usuario evaluador = usuarioRepo.findByCorreo(correoEvaluador)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario evaluador no encontrado con ID: " + correoEvaluador));

        // Calcular IMC y Clasificación (HU03)
        double imc = IMCCalculator.calcularIMC(evaluacionIMCRequest.getPesoKg(), evaluacionIMCRequest.getTallaM());
        double imcRedondeado = IMCCalculator.redondear(imc);
        ClasificacionIMC clasificacion = IMCCalculator.determinarClasificacionIMC(imcRedondeado);

        // Guardar en la base de datos
        EvaluacionIMC evaluacion = EvaluacionIMC.builder()
                .trabajador(trabajador)
                .pesoKg(evaluacionIMCRequest.getPesoKg())
                .tallaM(evaluacionIMCRequest.getTallaM())
                .imcCalculado(imcRedondeado)
                .clasificacion(clasificacion)
                .fechaEvaluacion(LocalDate.now())
                .evaluador(evaluador)
                .estado(EstadoEvaluacion.PENDIENTE)
                .build();

        EvaluacionIMC evaluacionGuardada = evaluacionIMCRepo.save(evaluacion);

        // Retornar la respuesta mapeada
        return mapToResponse(evaluacionGuardada);
    }

    @Override
    @Transactional(readOnly = true)
    public List<EvaluacionIMCResponse> listarTodas() {
        return evaluacionIMCRepo.findAllByOrderByIdDesc().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public EvaluacionIMCResponse actualizarIMC(Long evaluacionId, EvaluacionIMCRequest request, String correoUsuario) {
        EvaluacionIMC evaluacion = evaluacionIMCRepo.buscarPorIdConBloqueo(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluación IMC no encontrada con ID: " + evaluacionId));

        if (evaluacion.getEstado() != EstadoEvaluacion.PENDIENTE) {
            throw new IllegalStateException("Solo se pueden corregir evaluaciones con estado PENDIENTE.");
        }

        Usuario usuario = usuarioRepo.findByCorreo(correoUsuario)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        Map<String, Object> valoresAnteriores = Map.of("pesoKg", evaluacion.getPesoKg(), "tallaM", evaluacion.getTallaM(),
                       "imcCalculado", evaluacion.getImcCalculado(), "clasificacion", evaluacion.getClasificacion());

        double imc = IMCCalculator.calcularIMC(request.getPesoKg(), request.getTallaM());
        double imcRedondeado = IMCCalculator.redondear(imc);

        evaluacion.setPesoKg(request.getPesoKg());
        evaluacion.setTallaM(request.getTallaM());
        evaluacion.setImcCalculado(imcRedondeado);
        evaluacion.setClasificacion(IMCCalculator.determinarClasificacionIMC(imcRedondeado));

        correccionAuditoriaService.registrar(TipoEvaluacion.IMC, evaluacion.getId(), usuario, request.getMotivo(),
                valoresAnteriores, Map.of("pesoKg", evaluacion.getPesoKg(), "tallaM", evaluacion.getTallaM(),
                       "imcCalculado", evaluacion.getImcCalculado(), "clasificacion", evaluacion.getClasificacion()));

        return mapToResponse(evaluacionIMCRepo.save(evaluacion));
    }

    @Override
    @Transactional
    public EvaluacionIMCResponse aprobarEvaluacion(Long evaluacionId, String correoMedico) {
        EvaluacionIMC evaluacion = evaluacionIMCRepo.buscarPorIdConBloqueo(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluación no encontrada con ID: " + evaluacionId));

        Usuario medico = usuarioRepo.findByCorreo(correoMedico)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if (medico.getRol() != Rol.MEDICO || !Boolean.TRUE.equals(medico.getActivo())) {
            throw new IllegalStateException("Solo un usuario con rol MÉDICO puede aprobar evaluaciones.");
        }

        if (evaluacion.getEstado() != EstadoEvaluacion.PENDIENTE) {
            throw new IllegalStateException("Solo se pueden aprobar evaluaciones pendientes.");
        }

        evaluacion.setEstado(EstadoEvaluacion.APROBADO);

        return mapToResponse(evaluacionIMCRepo.save(evaluacion));
    }

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public EvaluacionIMCResponse enviarEvaluacion(Long evaluacionId, String correoMedico) {

        // 1. Registrar y reservar el intento.
        EnvioResultadoIMCService.ReservaEnvio reserva =
                envioResultadoIMCService.iniciarIntento(evaluacionId, correoMedico);

        DatosEnvioIMC datos;

        // 2. Preparar el documento y el correo.
        try {
            TransactionTemplate transaccion = new TransactionTemplate(transactionManager);
            transaccion.setReadOnly(true);

            datos = transaccion.execute(status -> {

                EvaluacionIMC evaluacion = evaluacionIMCRepo.findById(evaluacionId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Evaluación IMC no encontrada"));

                String correoActual = evaluacion.getTrabajador().getCorreo();

                if (correoActual == null
                        || !reserva.destinatario().equals(correoActual.trim())) {

                    throw new IllegalStateException(
                            "El correo del trabajador ha cambiado.");
                }

                byte[] pdfBytes = pdfGeneratorService.generarPdfIMC(evaluacion);

                String nombreArchivo = "Resultado_IMC_"
                        + evaluacion.getTrabajador().getDocumentoIdentidad()
                        + ".pdf";

                String nombre = HtmlUtils.htmlEscape(
                        evaluacion.getTrabajador().getNombres());

                String asunto = "Resultado de su Evaluación Médica Ocupacional - NutriSalud";

                String cuerpo = "<h3>Estimado/a " + nombre + ",</h3>"
                        + "<p>Adjunto encontrará el resultado de su evaluación de IMC realizada el "
                        + evaluacion.getFechaEvaluacion() + ".</p>"
                        + "<p>Atentamente,<br><b>Departamento de Salud Ocupacional - NutriSalud</b></p>";

                return new DatosEnvioIMC(
                        asunto,
                        cuerpo,
                        nombreArchivo,
                        pdfBytes,
                        mapToResponse(evaluacion));
            });

        } catch (RuntimeException e) {

            envioResultadoIMCService.finalizarIntento(
                    evaluacionId,
                    reserva.intentoId(),
                    EstadoEnvioCorreo.FALLIDO,
                    "Error durante la preparación del correo o PDF.");

            throw e;
        }

        // 3. Enviar el correo fuera de la transacción.
        try {

            emailService.enviarCorreoConPDF(
                    reserva.destinatario(),
                    datos.asunto(),
                    datos.cuerpo(),
                    datos.nombreArchivo(),
                    datos.pdfBytes());

        } catch (RuntimeException e) {

            EstadoEnvioCorreo estadoError = esFalloSMTPConfirmado(e)
                    ? EstadoEnvioCorreo.FALLIDO
                    : EstadoEnvioCorreo.INDETERMINADO;

            String detalle = estadoError == EstadoEnvioCorreo.FALLIDO
                    ? "No fue posible iniciar correctamente el envío SMTP."
                    : "No se pudo confirmar la aceptación del correo.";

            envioResultadoIMCService.finalizarIntento(
                    evaluacionId,
                    reserva.intentoId(),
                    estadoError,
                    detalle);

            throw e;
        }

        // 4. Confirmar el envío y actualizar el estado clínico.
        envioResultadoIMCService.finalizarIntento(
                evaluacionId,
                reserva.intentoId(),
                EstadoEnvioCorreo.ACEPTADO_SMTP,
                null);

        datos.respuesta().setEstado(EstadoEvaluacion.ENVIADO);

        return datos.respuesta();
    }

    // Identificar errores que impidieron iniciar el envío SMTP.
    private boolean esFalloSMTPConfirmado(Throwable error) {

        Throwable causa = error;

        while (causa != null) {

            if (causa instanceof MailAuthenticationException
                    || causa instanceof MailPreparationException
                    || causa instanceof MailParseException
                    || causa instanceof java.net.ConnectException
                    || causa instanceof java.net.UnknownHostException
                    || causa instanceof java.net.NoRouteToHostException) {

                return true;
            }

            if (causa instanceof MailSendException envioError) {

                Exception[] errores = envioError.getMessageExceptions();

                if (errores.length > 0) {
                    return java.util.Arrays.stream(errores)
                            .allMatch(this::esFalloSMTPConfirmado);
                }
            }

            causa = causa.getCause();
        }

        return false;
    }

    // Datos necesarios para enviar el correo sin mantener abierta una transacción.
    private record DatosEnvioIMC(
            String asunto,
            String cuerpo,
            String nombreArchivo,
            byte[] pdfBytes,
            EvaluacionIMCResponse respuesta) {
    }

    //Metodo Auxiliar
    private EvaluacionIMCResponse mapToResponse(EvaluacionIMC evaluacion){
        return EvaluacionIMCResponse.builder()
                .id(evaluacion.getId())
                .trabajadorId(evaluacion.getTrabajador().getId())
                .nombreTrabajador(evaluacion.getTrabajador().getNombres() + " " + evaluacion.getTrabajador().getApellidos())
                .pesoKg(evaluacion.getPesoKg())
                .tallaM(evaluacion.getTallaM())
                .imcCalculado(evaluacion.getImcCalculado())
                .clasificacion(evaluacion.getClasificacion())
                .fechaEvaluacion(evaluacion.getFechaEvaluacion())
                .fechaRegistro(evaluacion.getFechaRegistro())
                .estado(evaluacion.getEstado())
                .tipoEvaluacion("IMC")
                .nombreEvaluador(evaluacion.getEvaluador().getNombres() + " " + evaluacion.getEvaluador().getApellidos())
                .cargoEvaluador(evaluacion.getEvaluador().getCargo().getNombre())
                .documentoTrabajador(evaluacion.getTrabajador().getDocumentoIdentidad())   // NUEVO
                .razonSocialEmpresa(evaluacion.getTrabajador().getEmpresa().getRazonSocial()) // NUEVO
                .build();
    }

    @Override
    public EvaluacionIMCResponse obtenerDetalle(Long evaluacionId) {
        EvaluacionIMC evaluacion = evaluacionIMCRepo.findById(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluación no encontrada con ID: " + evaluacionId));
        return mapToResponse(evaluacion);
    }
}
