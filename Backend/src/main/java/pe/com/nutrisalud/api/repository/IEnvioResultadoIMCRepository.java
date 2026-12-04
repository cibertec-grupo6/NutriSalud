package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.com.nutrisalud.api.model.entity.EnvioResultadoIMC;
import pe.com.nutrisalud.api.model.enums.EstadoEnvioCorreo;

import java.util.Collection;
import java.util.List;

public interface IEnvioResultadoIMCRepository
        extends JpaRepository<EnvioResultadoIMC, Long> {

    List<EnvioResultadoIMC> findAllByEvaluacion_IdOrderByFechaIntentoDescIdDesc(
            Long evaluacionId);

    boolean existsByEvaluacion_IdAndEstadoIn(
            Long evaluacionId,
            Collection<EstadoEnvioCorreo> estados);

}