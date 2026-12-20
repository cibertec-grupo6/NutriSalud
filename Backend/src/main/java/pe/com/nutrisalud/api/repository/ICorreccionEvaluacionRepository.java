package pe.com.nutrisalud.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import pe.com.nutrisalud.api.model.entity.CorreccionEvaluacion;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;

public interface ICorreccionEvaluacionRepository
        extends JpaRepository<CorreccionEvaluacion, Long> {

    List<CorreccionEvaluacion>
        findByTipoEvaluacionAndEvaluacionIdOrderByFechaCorreccionAscIdAsc(
            TipoEvaluacion tipoEvaluacion,
            Long evaluacionId
        );
}