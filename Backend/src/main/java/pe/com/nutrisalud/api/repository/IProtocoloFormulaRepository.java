package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.com.nutrisalud.api.model.entity.ProtocoloFormula;

import java.util.List;
import java.util.Optional;

public interface IProtocoloFormulaRepository
        extends JpaRepository<ProtocoloFormula, Long> {

    List<ProtocoloFormula> findByProtocoloVersion_IdOrderByOrdenAsc(
            Long protocoloVersionId
    );

    Optional<ProtocoloFormula> findByProtocoloVersion_IdAndCodigoIndicador(
            Long protocoloVersionId,
            String codigoIndicador
    );
}