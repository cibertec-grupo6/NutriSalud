package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import pe.com.nutrisalud.api.model.entity.ProtocoloEvaluacion;

import java.util.Optional;

public interface IProtocoloEvaluacionRepository
        extends JpaRepository<ProtocoloEvaluacion, Long> {

    Optional<ProtocoloEvaluacion> findByNombre(String nombre);

    boolean existsByNombre(String nombre);
}
