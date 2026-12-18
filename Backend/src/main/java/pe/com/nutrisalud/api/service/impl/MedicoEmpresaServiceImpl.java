package pe.com.nutrisalud.api.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.com.nutrisalud.api.exception.ResourceNotFoundException;
import pe.com.nutrisalud.api.model.dto.response.EmpresaResponse;
import pe.com.nutrisalud.api.model.entity.Empresa;
import pe.com.nutrisalud.api.model.entity.MedicoEmpresa;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.Rol;
import pe.com.nutrisalud.api.model.enums.TipoEventoAuditoria;
import pe.com.nutrisalud.api.repository.IEmpresaRepository;
import pe.com.nutrisalud.api.repository.IMedicoEmpresaRepository;
import pe.com.nutrisalud.api.repository.IUsuarioRepository;
import pe.com.nutrisalud.api.service.AuditoriaService;
import pe.com.nutrisalud.api.service.IMedicoEmpresaService;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class MedicoEmpresaServiceImpl implements IMedicoEmpresaService {

    private final IMedicoEmpresaRepository medicoEmpresaRepository;
    private final IUsuarioRepository usuarioRepository;
    private final IEmpresaRepository empresaRepository;
    private final AuditoriaService auditoriaService;

    @Override
    @Transactional(readOnly = true)
    public void validarAcceso(String correoMedico, Long empresaId) {
        if (empresaId == null) {
            throw new IllegalArgumentException("El parámetro 'empresaId' es obligatorio.");
        }

        Usuario medico = usuarioRepository.findByCorreo(correoMedico)
                .orElseThrow(() -> new AccessDeniedException("El usuario autenticado no existe."));

        if (medico.getRol() != Rol.MEDICO) {
            throw new AccessDeniedException("Solo un usuario con rol MEDICO puede consultar el dashboard.");
        }

        if (!medicoEmpresaRepository.existsByMedicoIdAndEmpresaIdAndActivoTrue(medico.getId(), empresaId)) {
            throw new AccessDeniedException("No tiene acceso a la empresa con ID: " + empresaId);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<Long> obtenerEmpresaIdsAutorizadas(String correoMedico) {
        Usuario medico = obtenerMedicoPorCorreo(correoMedico);
        return medicoEmpresaRepository.findEmpresaIdsByMedicoId(medico.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<EmpresaResponse> listarEmpresasAutorizadas(String correoMedico) {
        Usuario medico = obtenerMedicoPorCorreo(correoMedico);
        return listarEmpresasAsignadasInterno(medico.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<EmpresaResponse> listarEmpresasAsignadas(Long medicoId) {
        obtenerMedicoPorId(medicoId);
        return listarEmpresasAsignadasInterno(medicoId);
    }

    @Override
    @Transactional
    public List<EmpresaResponse> asignarEmpresas(Long medicoId, List<Long> empresaIds) {
        Usuario medico = obtenerMedicoPorId(medicoId);

        if (empresaIds == null || empresaIds.isEmpty()) {
            throw new IllegalArgumentException("Debe indicar al menos una empresa para asignar.");
        }

        Set<Long> idsUnicos = new LinkedHashSet<>(empresaIds);
        for (Long empresaId : idsUnicos) {
            if (empresaId == null) {
                throw new IllegalArgumentException("Los IDs de empresa no pueden ser nulos.");
            }

            Empresa empresa = empresaRepository.findById(empresaId)
                    .orElseThrow(() -> new ResourceNotFoundException("Empresa no encontrada con ID: " + empresaId));

            MedicoEmpresa asignacion = medicoEmpresaRepository
                    .findByMedicoIdAndEmpresaId(medico.getId(), empresaId)
                    .orElse(null);

            if (asignacion == null) {
                asignacion = MedicoEmpresa.builder()
                        .medico(medico)
                        .empresa(empresa)
                        .fechaAsignacion(LocalDateTime.now())
                        .activo(Boolean.TRUE)
                        .build();
            } else {
                asignacion.setActivo(Boolean.TRUE);
                if (asignacion.getFechaAsignacion() == null) {
                    asignacion.setFechaAsignacion(LocalDateTime.now());
                }
            }

            medicoEmpresaRepository.save(asignacion);
        }

        // HU26 CA02: constancia del cambio de permisos (solo ids de empresa)
        auditoriaService.registrarCambioAdministrativo(
                TipoEventoAuditoria.EMPRESAS_ASIGNADAS, medico,
                "Empresas (IDs): " + idsUnicos.stream().map(String::valueOf)
                        .collect(java.util.stream.Collectors.joining(", ")));

        return listarEmpresasAsignadasInterno(medico.getId());
    }

    @Override
    @Transactional
    public void quitarEmpresa(Long medicoId, Long empresaId) {
        Usuario medico = obtenerMedicoPorId(medicoId);

        MedicoEmpresa asignacion = medicoEmpresaRepository
                .findByMedicoIdAndEmpresaId(medicoId, empresaId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No existe una asignación entre el médico " + medicoId + " y la empresa " + empresaId));

        asignacion.setActivo(Boolean.FALSE);
        medicoEmpresaRepository.save(asignacion);

        // HU26 CA02: constancia del permiso retirado
        auditoriaService.registrarCambioAdministrativo(
                TipoEventoAuditoria.EMPRESA_RETIRADA, medico, "Empresa ID: " + empresaId);
    }

    private List<EmpresaResponse> listarEmpresasAsignadasInterno(Long medicoId) {
        return medicoEmpresaRepository.findActivasConEmpresa(medicoId).stream()
                .map(MedicoEmpresa::getEmpresa)
                .map(this::mapEmpresaToResponse)
                .toList();
    }

    private Usuario obtenerMedicoPorCorreo(String correo) {
        return usuarioRepository.findByCorreo(correo)
                .orElseThrow(() -> new AccessDeniedException("El usuario autenticado no existe."));
    }

    private Usuario obtenerMedicoPorId(Long medicoId) {
        Usuario medico = usuarioRepository.findById(medicoId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + medicoId));

        if (medico.getRol() != Rol.MEDICO) {
            throw new IllegalArgumentException("El usuario con ID " + medicoId + " no tiene rol MEDICO.");
        }

        return medico;
    }

    private EmpresaResponse mapEmpresaToResponse(Empresa empresa) {
        return EmpresaResponse.builder()
                .id(empresa.getId())
                .razonSocial(empresa.getRazonSocial())
                .ruc(empresa.getRuc())
                .sector(empresa.getSector())
                .direccion(empresa.getDireccion())
                .correoContacto(empresa.getCorreoContacto())
                .telefono(empresa.getTelefono())
                .fechaRegistro(empresa.getFechaRegistro())
                .build();
    }
}
