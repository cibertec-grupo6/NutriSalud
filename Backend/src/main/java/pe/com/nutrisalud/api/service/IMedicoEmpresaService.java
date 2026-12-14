package pe.com.nutrisalud.api.service;

import pe.com.nutrisalud.api.model.dto.response.EmpresaResponse;

import java.util.List;

public interface IMedicoEmpresaService {

    /**
     * Lanza AccessDeniedException si el médico autenticado no tiene la empresa asignada.
     */
    void validarAcceso(String correoMedico, Long empresaId);

    List<Long> obtenerEmpresaIdsAutorizadas(String correoMedico);

    List<EmpresaResponse> listarEmpresasAutorizadas(String correoMedico);

    List<EmpresaResponse> listarEmpresasAsignadas(Long medicoId);

    List<EmpresaResponse> asignarEmpresas(Long medicoId, List<Long> empresaIds);

    void quitarEmpresa(Long medicoId, Long empresaId);
}
