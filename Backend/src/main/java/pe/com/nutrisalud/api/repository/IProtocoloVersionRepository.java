package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.com.nutrisalud.api.model.entity.ProtocoloVersion;
import pe.com.nutrisalud.api.model.enums.EstadoProtocoloVersion;

import java.util.List;
import java.util.Optional;

public interface IProtocoloVersionRepository
        extends JpaRepository<ProtocoloVersion, Long> {

    List<ProtocoloVersion> findByProtocolo_IdOrderByNumeroVersionDesc(
            Long protocoloId
    );

    Optional<ProtocoloVersion> findByProtocolo_IdAndNumeroVersion(
            Long protocoloId,
            Integer numeroVersion
    );

    List<ProtocoloVersion> findByEstadoOrderByFechaCreacionDesc(
            EstadoProtocoloVersion estado
    );

    boolean existsByProtocolo_IdAndEstado(
            Long protocoloId,
            EstadoProtocoloVersion estado
    );
}