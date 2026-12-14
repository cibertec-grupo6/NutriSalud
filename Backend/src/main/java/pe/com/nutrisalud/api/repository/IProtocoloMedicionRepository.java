package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.com.nutrisalud.api.model.entity.ProtocoloMedicion;

import java.util.List;

import java.util.Optional;

public interface IProtocoloMedicionRepository
        extends JpaRepository<ProtocoloMedicion, Long> {

    List<ProtocoloMedicion> findByProtocoloVersion_IdOrderByOrdenAsc(
            Long protocoloVersionId
    );

    Optional<ProtocoloMedicion> findByProtocoloVersion_IdAndCodigo(
            Long protocoloVersionId,
            String codigo
    );

    boolean existsByProtocoloVersion_IdAndCodigo(
            Long protocoloVersionId,
            String codigo
    );
}