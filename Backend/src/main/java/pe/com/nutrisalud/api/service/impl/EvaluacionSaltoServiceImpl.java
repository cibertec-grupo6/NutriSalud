package pe.com.nutrisalud.api.service.impl;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import pe.com.nutrisalud.api.exception.ResourceNotFoundException;
import pe.com.nutrisalud.api.model.dto.request.EvaluacionSaltoRequest;
import pe.com.nutrisalud.api.model.dto.response.EvaluacionSaltoResponse;
import pe.com.nutrisalud.api.model.entity.EvaluacionSalto;
import pe.com.nutrisalud.api.model.entity.ProtocoloVersion;
import pe.com.nutrisalud.api.model.entity.Trabajador;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.ClasificacionSalto;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;
import pe.com.nutrisalud.api.model.enums.EstadoProtocoloVersion;
import pe.com.nutrisalud.api.model.enums.Rol;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;
import pe.com.nutrisalud.api.repository.IEvaluacionSaltoRepository;
import pe.com.nutrisalud.api.repository.IProtocoloVersionRepository;
import pe.com.nutrisalud.api.repository.ITrabajadorRepository;
import pe.com.nutrisalud.api.repository.IUsuarioRepository;
import pe.com.nutrisalud.api.service.CorreccionAuditoriaService;
import pe.com.nutrisalud.api.service.IEvaluacionSaltoService;
import pe.com.nutrisalud.api.util.PdfGeneratorService;
import pe.com.nutrisalud.api.util.SaltoVerticalCalculator;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;
import java.util.Map;

@RequiredArgsConstructor
@Service
public class EvaluacionSaltoServiceImpl implements IEvaluacionSaltoService {

    private final IEvaluacionSaltoRepository evaluacionSaltoRepository;
    private final ITrabajadorRepository trabajadorRepository;
    private final IUsuarioRepository usuarioRepository;
    private final PdfGeneratorService pdfGeneratorService;
    private final pe.com.nutrisalud.api.service.NotificacionResultadoService notificacionResultadoService;
    private final IProtocoloVersionRepository protocoloVersionRepository;
    private final CorreccionAuditoriaService correccionAuditoriaService;

    @Override
    public EvaluacionSaltoResponse registrarYCalcularSalto(EvaluacionSaltoRequest request, String correoEvaluador) {
        Trabajador trabajador = trabajadorRepository.findById(request.getTrabajadorId())
                .orElseThrow(() -> new ResourceNotFoundException("Trabajador no encontrado con ID: " + request.getTrabajadorId()));

        Usuario evaluador = usuarioRepository.findByCorreo(correoEvaluador)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario evaluador no encontrado con el correo: " + correoEvaluador));

        // Validar lógica de negocio: el alcance con salto debe ser mayor o igual al de reposo
        if (request.getAlcanceSaltoCm() < request.getAlcanceReposoCm()) {
            throw new IllegalArgumentException("El alcance con salto no puede ser menor que el alcance en reposo.");
        }

        double alturaSalto = SaltoVerticalCalculator.calcularAlturaSalto(request.getAlcanceSaltoCm(), request.getAlcanceReposoCm());
        double alturaRedondeada = SaltoVerticalCalculator.redondear(alturaSalto);
        ClasificacionSalto clasificacion = SaltoVerticalCalculator.determinarClasificacion(alturaRedondeada);
        
        ProtocoloVersion protocoloVersion = null;
        if (request.getProtocoloVersionId() != null) {
            protocoloVersion = protocoloVersionRepository.findById(request.getProtocoloVersionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Versión de protocolo no encontrada con ID: " + request.getProtocoloVersionId()));
            if (protocoloVersion.getEstado() != EstadoProtocoloVersion.APROBADO) {
                throw new IllegalStateException("No se puede usar una versión de protocolo que no está APROBADA.");
            }
        }
        
        EvaluacionSalto evaluacion = EvaluacionSalto.builder()
                .trabajador(trabajador)
                .alcanceReposoCm(request.getAlcanceReposoCm())
                .alcanceSaltoCm(request.getAlcanceSaltoCm())
                .alturaSaltoCm(alturaRedondeada)
                .clasificacionRendimiento(clasificacion)
                .fechaEvaluacion(LocalDate.now())
                .evaluador(evaluador)
                .estado(EstadoEvaluacion.PENDIENTE)
                .protocoloVersion(protocoloVersion)
                .build();

        return mapToResponse(evaluacionSaltoRepository.save(evaluacion));
    }

    @Override
    @Transactional(readOnly = true)
    public List<EvaluacionSaltoResponse> listarTodas() {
        return evaluacionSaltoRepository.findAllByOrderByIdDesc().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public EvaluacionSaltoResponse obtenerPorId(Long evaluacionId) {
        EvaluacionSalto evaluacion = evaluacionSaltoRepository.findById(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluación de salto no encontrada con ID: " + evaluacionId));
        return mapToResponse(evaluacion);
    }

    @Override
    @Transactional
    public EvaluacionSaltoResponse actualizarSalto(Long evaluacionId, EvaluacionSaltoRequest request, String correoUsuario) {
        EvaluacionSalto evaluacion = evaluacionSaltoRepository.buscarParaActualizar(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluación de salto no encontrada con ID: " + evaluacionId));

        if (evaluacion.getEstado() != EstadoEvaluacion.PENDIENTE) {
            throw new IllegalStateException("Solo se pueden corregir evaluaciones con estado PENDIENTE.");
        }
        if (request.getAlcanceSaltoCm() < request.getAlcanceReposoCm()) {
            throw new IllegalArgumentException("El alcance con salto no puede ser menor que el alcance en reposo.");
        }

        Usuario usuario = usuarioRepository.findByCorreo(correoUsuario)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        Map<String, Object> valoresAnteriores = Map.of("alcanceReposoCm", evaluacion.getAlcanceReposoCm(), "alcanceSaltoCm", evaluacion.getAlcanceSaltoCm(),
                       "alturaSaltoCm", evaluacion.getAlturaSaltoCm(), "clasificacion", evaluacion.getClasificacionRendimiento());

        double alturaSalto = SaltoVerticalCalculator.calcularAlturaSalto(request.getAlcanceSaltoCm(), request.getAlcanceReposoCm());
        double alturaRedondeada = SaltoVerticalCalculator.redondear(alturaSalto);

        evaluacion.setAlcanceReposoCm(request.getAlcanceReposoCm());
        evaluacion.setAlcanceSaltoCm(request.getAlcanceSaltoCm());
        evaluacion.setAlturaSaltoCm(alturaRedondeada);
        evaluacion.setClasificacionRendimiento(SaltoVerticalCalculator.determinarClasificacion(alturaRedondeada));

        correccionAuditoriaService.registrar(TipoEvaluacion.SALTO_VERTICAL, evaluacion.getId(), usuario, request.getMotivo(),
                valoresAnteriores, Map.of("alcanceReposoCm", evaluacion.getAlcanceReposoCm(), "alcanceSaltoCm", evaluacion.getAlcanceSaltoCm(),
                       "alturaSaltoCm", evaluacion.getAlturaSaltoCm(), "clasificacion", evaluacion.getClasificacionRendimiento()));

        return mapToResponse(evaluacionSaltoRepository.save(evaluacion));
    }

    @Override
    @Transactional
    public EvaluacionSaltoResponse aprobarEvaluacion(Long evaluacionId, String correoMedico) {
        EvaluacionSalto evaluacion = evaluacionSaltoRepository.buscarParaActualizar(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluación de salto no encontrada con ID: " + evaluacionId));

        Usuario medico = usuarioRepository.findByCorreo(correoMedico)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if (medico.getRol() != Rol.MEDICO || !Boolean.TRUE.equals(medico.getActivo())) {
            throw new IllegalStateException("Solo un usuario con rol MÉDICO puede aprobar evaluaciones.");
        }

        if (evaluacion.getEstado() != EstadoEvaluacion.PENDIENTE) {
            throw new IllegalStateException("Solo se pueden aprobar evaluaciones pendientes.");
        }
        evaluacion.setAprobador(medico);
        evaluacion.setFechaAprobacion(java.time.LocalDateTime.now());
        evaluacion.setEstado(EstadoEvaluacion.APROBADO);
        return mapToResponse(evaluacionSaltoRepository.save(evaluacion));
    }

    @Override
    @Transactional
    public EvaluacionSaltoResponse enviarEvaluacion(Long evaluacionId, String correoMedico) {
        EvaluacionSalto evaluacion = evaluacionSaltoRepository.buscarParaActualizar(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluación de salto no encontrada con ID: " + evaluacionId));

        Usuario medico = usuarioRepository.findByCorreo(correoMedico)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if (medico.getRol() != Rol.MEDICO || !Boolean.TRUE.equals(medico.getActivo())) {
            throw new IllegalStateException("Solo un usuario con rol MÉDICO puede enviar evaluaciones.");
        }

        // Validación de seguridad: No se puede enviar si no está aprobado primero
        if (evaluacion.getEstado() != EstadoEvaluacion.APROBADO) {
            throw new IllegalStateException("La evaluación debe estar APROBADA antes de poder enviarla.");
        }

        String nombreArchivo = "Resultado_SaltoVertical_" + evaluacion.getTrabajador().getDocumentoIdentidad() + ".pdf";

        // 2. Enviar el correo al trabajador
        String asunto = "Resultado de su Evaluación Física (Salto Vertical) - NutriSalud";
        String cuerpo = "<h3>Estimado/a " + evaluacion.getTrabajador().getNombres() + ",</h3>" +
                "<p>Adjunto encontrará el resultado de su prueba de Salto Vertical (Test de Sargent) realizada el " + evaluacion.getFechaEvaluacion() + ".</p>" +
                "<p>Su altura de salto fue de <b>" + evaluacion.getAlturaSaltoCm() + " cm</b>, con una clasificación de <b>" + evaluacion.getClasificacionRendimiento().name().replace('_', ' ') + "</b>.</p>" +
                "<p>Atentamente,<br><b>Departamento de Salud Ocupacional - NutriSalud</b></p>";

        EvaluacionSaltoResponse respuesta = mapToResponse(evaluacion);
        notificacionResultadoService.enviar("SALTO_VERTICAL", evaluacionId, evaluacion.getTrabajador(), medico,
                asunto, cuerpo, nombreArchivo, () -> pdfGeneratorService.generarPdfSaltoVertical(evaluacion));

        // El estado clinico aprobado se conserva; el resultado del correo se guarda por intento.

        return respuesta;
    }
    
    
    
    @Override
    @Transactional(readOnly = true)
    public EvaluacionSaltoResponse consultarEvaluacion(
            Long evaluacionId, Long trabajadorId) {

        EvaluacionSalto evaluacion =
                evaluacionSaltoRepository.findById(evaluacionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Evaluación de salto no encontrada"));

        if (!evaluacion.getTrabajador().getId().equals(trabajadorId)) {
            throw new ResourceNotFoundException(
                    "Evaluación no encontrada para el trabajador seleccionado");
        }

        return mapToResponse(evaluacion);
    }
    
    
    
    
    

    private EvaluacionSaltoResponse mapToResponse(EvaluacionSalto evaluacion) {
        return EvaluacionSaltoResponse.builder()
                .id(evaluacion.getId())
                .trabajadorId(evaluacion.getTrabajador().getId())
                .nombreTrabajador(evaluacion.getTrabajador().getNombres() + " " + evaluacion.getTrabajador().getApellidos())
                .alcanceReposoCm(evaluacion.getAlcanceReposoCm())
                .alcanceSaltoCm(evaluacion.getAlcanceSaltoCm())
                .alturaSaltoCm(evaluacion.getAlturaSaltoCm())
                .clasificacionRendimiento(evaluacion.getClasificacionRendimiento())
                .fechaEvaluacion(evaluacion.getFechaEvaluacion())
                // Fecha de registro de la evaluación.
                .fechaRegistro(evaluacion.getFechaRegistro())
                .estado(evaluacion.getEstado())
                .tipoEvaluacion("SALTO_VERTICAL")
                .nombreEvaluador(evaluacion.getEvaluador().getNombres() + " " + evaluacion.getEvaluador().getApellidos())
                .cargoEvaluador(evaluacion.getEvaluador().getCargo().getNombre())
                // Identificación del trabajador y su empresa.
                .documentoTrabajador(evaluacion.getTrabajador().getDocumentoIdentidad())
                .razonSocialEmpresa(evaluacion.getTrabajador().getEmpresa().getRazonSocial())
                .protocolo(pe.com.nutrisalud.api.model.enums.TipoEvaluacion.SALTO_VERTICAL.getProtocolo())
                .formula(pe.com.nutrisalud.api.model.enums.TipoEvaluacion.SALTO_VERTICAL.getFormula())
                .unidadResultado(pe.com.nutrisalud.api.model.enums.TipoEvaluacion.SALTO_VERTICAL.getUnidadResultado())
                .protocoloVersionId(evaluacion.getProtocoloVersion() != null ? evaluacion.getProtocoloVersion().getId() : null)
                .nombreProtocolo(evaluacion.getProtocoloVersion() != null ? evaluacion.getProtocoloVersion().getProtocolo().getNombre() : null)
                .numeroVersionProtocolo(evaluacion.getProtocoloVersion() != null ? evaluacion.getProtocoloVersion().getNumeroVersion() : null)
                .build();
    }
}