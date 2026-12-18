package pe.com.nutrisalud.api.service;

import pe.com.nutrisalud.api.model.dto.request.EvaluacionSaltoRequest;
import pe.com.nutrisalud.api.model.dto.response.EvaluacionSaltoResponse;

import java.util.List;

public interface IEvaluacionSaltoService {
    EvaluacionSaltoResponse registrarYCalcularSalto(EvaluacionSaltoRequest request, String correoEvaluador);
    List<EvaluacionSaltoResponse> listarTodas();
    EvaluacionSaltoResponse obtenerPorId(Long evaluacionId);
    EvaluacionSaltoResponse actualizarSalto(Long evaluacionId, EvaluacionSaltoRequest request, String correoUsuario);
    EvaluacionSaltoResponse aprobarEvaluacion(Long evaluacionId, String correoMedico);
    EvaluacionSaltoResponse enviarEvaluacion(Long evaluacionId, String correoMedico);
    EvaluacionSaltoResponse consultarEvaluacion(Long evaluacionId, Long trabajadorId);
}
