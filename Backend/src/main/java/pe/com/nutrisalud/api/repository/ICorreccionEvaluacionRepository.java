package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.com.nutrisalud.api.model.entity.CorreccionEvaluacion;

public interface ICorreccionEvaluacionRepository extends JpaRepository<CorreccionEvaluacion, Long> {
}