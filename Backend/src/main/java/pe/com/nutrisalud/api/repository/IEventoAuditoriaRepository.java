package pe.com.nutrisalud.api.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.com.nutrisalud.api.model.entity.EventoAuditoria;
import pe.com.nutrisalud.api.model.enums.CategoriaEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.TipoEventoAuditoria;

import java.time.LocalDateTime;

public interface IEventoAuditoriaRepository extends JpaRepository<EventoAuditoria, Long> {

    /**
     * Búsqueda con filtros opcionales. {@code fechaHasta} es exclusiva (se envía el
     * inicio del día siguiente) y {@code cuenta} ya viene como patrón LIKE en minúsculas.
     */
    @Query(value = "SELECT e FROM EventoAuditoria e "
            + "WHERE (:categoria IS NULL OR e.categoria = :categoria) "
            + "AND (:tipo IS NULL OR e.tipoEvento = :tipo) "
            + "AND (:desde IS NULL OR e.fechaEvento >= :desde) "
            + "AND (:hasta IS NULL OR e.fechaEvento < :hasta) "
            + "AND (:cuenta IS NULL OR LOWER(e.cuentaCorreo) LIKE :cuenta "
            + "     OR LOWER(e.responsableCorreo) LIKE :cuenta) "
            + "ORDER BY e.fechaEvento DESC, e.id DESC",
            countQuery = "SELECT COUNT(e) FROM EventoAuditoria e "
                    + "WHERE (:categoria IS NULL OR e.categoria = :categoria) "
                    + "AND (:tipo IS NULL OR e.tipoEvento = :tipo) "
                    + "AND (:desde IS NULL OR e.fechaEvento >= :desde) "
                    + "AND (:hasta IS NULL OR e.fechaEvento < :hasta) "
                    + "AND (:cuenta IS NULL OR LOWER(e.cuentaCorreo) LIKE :cuenta "
                    + "     OR LOWER(e.responsableCorreo) LIKE :cuenta)")
    Page<EventoAuditoria> buscar(@Param("categoria") CategoriaEventoAuditoria categoria,
                                 @Param("tipo") TipoEventoAuditoria tipo,
                                 @Param("desde") LocalDateTime desde,
                                 @Param("hasta") LocalDateTime hasta,
                                 @Param("cuenta") String cuenta,
                                 Pageable pageable);
}
