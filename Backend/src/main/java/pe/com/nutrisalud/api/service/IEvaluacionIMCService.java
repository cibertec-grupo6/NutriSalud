package pe.com.nutrisalud.api.service;

import pe.com.nutrisalud.api.model.dto.request.EvaluacionIMCRequest;
import pe.com.nutrisalud.api.model.dto.response.EvaluacionIMCResponse;

import java.util.List;

public interface IEvaluacionIMCService {
    EvaluacionIMCResponse registrarYCalcularIMC(EvaluacionIMCRequest evaluacionIMCRequest, String correoEvaluador);

    List<EvaluacionIMCResponse> listarTodas();

    EvaluacionIMCResponse obtenerPorId(Long evaluacionId);

    EvaluacionIMCResponse actualizarIMC(Long evaluacionId, EvaluacionIMCRequest evaluacionIMCRequest);

    // 1. Solo cambia el estado a APROBADO
    EvaluacionIMCResponse aprobarEvaluacion(Long evaluacionId, String correoMedico);

    // 2. Genera PDF, envía correo y cambia el estado a ENVIADO
    EvaluacionIMCResponse enviarEvaluacion(Long evaluacionId, String correoMedico);
    
    EvaluacionIMCResponse obtenerDetalle(Long evaluacionId);
}
