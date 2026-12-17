package pe.com.nutrisalud.api.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.com.nutrisalud.api.exception.ResourceNotFoundException;
import pe.com.nutrisalud.api.model.dto.request.ProtocoloFormulaRequest;
import pe.com.nutrisalud.api.model.dto.request.ProtocoloMedicionRequest;
import pe.com.nutrisalud.api.model.dto.request.ProtocoloRequest;
import pe.com.nutrisalud.api.model.dto.request.ProtocoloVersionRequest;
import pe.com.nutrisalud.api.model.dto.response.*;
import pe.com.nutrisalud.api.model.entity.*;
import pe.com.nutrisalud.api.model.enums.EstadoProtocoloVersion;
import pe.com.nutrisalud.api.model.enums.Rol;
import pe.com.nutrisalud.api.repository.*;
import pe.com.nutrisalud.api.service.IProtocoloService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProtocoloServiceImpl implements IProtocoloService {

    private final IProtocoloEvaluacionRepository protocoloRepo;
    private final IProtocoloVersionRepository versionRepo;
    private final IProtocoloMedicionRepository medicionRepo;
    private final IProtocoloFormulaRepository formulaRepo;
    private final IUsuarioRepository usuarioRepo;

    @Override
    @Transactional
    public ProtocoloResponse crearProtocolo(ProtocoloRequest request) {
        if (protocoloRepo.existsByNombre(request.getNombre())) {
            throw new IllegalArgumentException("Ya existe un protocolo registrado con ese nombre.");
        }
        ProtocoloEvaluacion protocolo = ProtocoloEvaluacion.builder()
                .nombre(request.getNombre())
                .descripcion(request.getDescripcion())
                .activo(true)
                .build();
        return mapToResponse(protocoloRepo.save(protocolo));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProtocoloResponse> listarProtocolos() {
        return protocoloRepo.findAll().stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ProtocoloResponse obtenerProtocolo(Long protocoloId) {
        ProtocoloEvaluacion protocolo = protocoloRepo.findById(protocoloId)
                .orElseThrow(() -> new ResourceNotFoundException("Protocolo no encontrado con ID: " + protocoloId));
        return mapToResponse(protocolo);
    }

    @Override
    @Transactional
    public ProtocoloVersionResponse crearVersion(Long protocoloId, ProtocoloVersionRequest request) {
        ProtocoloEvaluacion protocolo = protocoloRepo.findById(protocoloId)
                .orElseThrow(() -> new ResourceNotFoundException("Protocolo no encontrado con ID: " + protocoloId));

        int siguienteNumero = versionRepo.findByProtocolo_IdOrderByNumeroVersionDesc(protocoloId).stream()
                .findFirst()
                .map(v -> v.getNumeroVersion() + 1)
                .orElse(1);

        ProtocoloVersion version = ProtocoloVersion.builder()
                .protocolo(protocolo)
                .numeroVersion(siguienteNumero)
                .estado(EstadoProtocoloVersion.BORRADOR)
                .build();

        for (ProtocoloMedicionRequest m : request.getMediciones()) {
            version.getMediciones().add(ProtocoloMedicion.builder()
                    .protocoloVersion(version)
                    .codigo(m.getCodigo())
                    .nombre(m.getNombre())
                    .unidad(m.getUnidad())
                    .tipoDato(m.getTipoDato())
                    .obligatoria(m.getObligatoria())
                    .orden(m.getOrden())
                    .build());
        }
        for (ProtocoloFormulaRequest f : request.getFormulas()) {
            version.getFormulas().add(ProtocoloFormula.builder()
                    .protocoloVersion(version)
                    .codigoIndicador(f.getCodigoIndicador())
                    .nombre(f.getNombre())
                    .expresion(f.getExpresion())
                    .unidadResultado(f.getUnidadResultado())
                    .orden(f.getOrden())
                    .build());
        }

        return mapToVersionResponse(versionRepo.save(version));
    }

    @Override
    @Transactional(readOnly = true)
    public ProtocoloVersionResponse obtenerVersion(Long versionId) {
        ProtocoloVersion version = versionRepo.findById(versionId)
                .orElseThrow(() -> new ResourceNotFoundException("Versión de protocolo no encontrada con ID: " + versionId));
        return mapToVersionResponse(version);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProtocoloVersionResponse> listarVersionesAprobadas() {
        return versionRepo.findByEstadoOrderByFechaCreacionDesc(EstadoProtocoloVersion.APROBADO).stream()
                .map(this::mapToVersionResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ProtocoloVersionResponse aprobarVersion(Long versionId, String correoAprobador) {
        ProtocoloVersion version = versionRepo.findById(versionId)
                .orElseThrow(() -> new ResourceNotFoundException("Versión de protocolo no encontrada con ID: " + versionId));

        if (version.getEstado() == EstadoProtocoloVersion.APROBADO) {
            throw new IllegalStateException("Esta versión del protocolo ya se encuentra aprobada.");
        }

        Usuario aprobador = usuarioRepo.findByCorreo(correoAprobador)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if (aprobador.getRol() != Rol.MEDICO || !Boolean.TRUE.equals(aprobador.getActivo())) {
            throw new IllegalStateException("Solo un usuario con rol MÉDICO puede aprobar un protocolo.");
        }

        version.setAprobador(aprobador);
        version.setFechaAprobacion(LocalDateTime.now());
        version.setEstado(EstadoProtocoloVersion.APROBADO);

        return mapToVersionResponse(versionRepo.save(version));
    }

    private ProtocoloResponse mapToResponse(ProtocoloEvaluacion protocolo) {
        return ProtocoloResponse.builder()
                .id(protocolo.getId())
                .nombre(protocolo.getNombre())
                .descripcion(protocolo.getDescripcion())
                .activo(protocolo.getActivo())
                .fechaCreacion(protocolo.getFechaCreacion())
                .versiones(protocolo.getVersiones().stream().map(this::mapToVersionResponse).collect(Collectors.toList()))
                .build();
    }

    private ProtocoloVersionResponse mapToVersionResponse(ProtocoloVersion version) {
        return ProtocoloVersionResponse.builder()
                .id(version.getId())
                .protocoloId(version.getProtocolo().getId())
                .nombreProtocolo(version.getProtocolo().getNombre())
                .numeroVersion(version.getNumeroVersion())
                .estado(version.getEstado())
                .fechaCreacion(version.getFechaCreacion())
                .fechaAprobacion(version.getFechaAprobacion())
                .nombreAprobador(version.getAprobador() != null
                        ? version.getAprobador().getNombres() + " " + version.getAprobador().getApellidos()
                        : null)
                .mediciones(version.getMediciones().stream()
                        .sorted((a, b) -> a.getOrden().compareTo(b.getOrden()))
                        .map(m -> ProtocoloMedicionResponse.builder()
                                .id(m.getId()).codigo(m.getCodigo()).nombre(m.getNombre())
                                .unidad(m.getUnidad()).tipoDato(m.getTipoDato())
                                .obligatoria(m.getObligatoria()).orden(m.getOrden()).build())
                        .collect(Collectors.toList()))
                .formulas(version.getFormulas().stream()
                        .sorted((a, b) -> a.getOrden().compareTo(b.getOrden()))
                        .map(f -> ProtocoloFormulaResponse.builder()
                                .id(f.getId()).codigoIndicador(f.getCodigoIndicador()).nombre(f.getNombre())
                                .expresion(f.getExpresion()).unidadResultado(f.getUnidadResultado())
                                .orden(f.getOrden()).build())
                        .collect(Collectors.toList()))
                .build();
    }
}