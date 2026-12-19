package pe.com.nutrisalud.api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.com.nutrisalud.api.model.entity.CorreccionEvaluacion;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;
import pe.com.nutrisalud.api.repository.ICorreccionEvaluacionRepository;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CorreccionAuditoriaService {

    private final ICorreccionEvaluacionRepository correccionRepo;
    private final JsonMapper jsonMapper;

    public void registrar(TipoEvaluacion tipo, Long evaluacionId, Usuario usuario,
                           String motivo, Map<String, Object> valoresAnteriores, Map<String, Object> valoresNuevos) {
        if (motivo == null || motivo.isBlank()) {
            throw new IllegalArgumentException("El motivo de la corrección es obligatorio.");
        }
        java.util.Objects.requireNonNull(valoresNuevos, "Los valores nuevos son obligatorios.");
        String snapshot = jsonMapper.writeValueAsString(valoresAnteriores);

        correccionRepo.save(CorreccionEvaluacion.builder()
                .tipoEvaluacion(tipo)
                .evaluacionId(evaluacionId)
                .valoresAnteriores(snapshot)
                .valoresNuevos(jsonMapper.writeValueAsString(valoresNuevos))
                .motivo(motivo)
                .usuario(usuario)
                .fechaCorreccion(LocalDateTime.now())
                .build());
    }
}