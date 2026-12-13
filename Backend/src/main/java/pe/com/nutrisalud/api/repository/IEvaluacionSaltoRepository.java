package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.com.nutrisalud.api.model.entity.EvaluacionSalto;
import pe.com.nutrisalud.api.model.enums.ClasificacionSalto;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface IEvaluacionSaltoRepository extends JpaRepository<EvaluacionSalto, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM EvaluacionSalto e WHERE e.id = :id")
    java.util.Optional<EvaluacionSalto> buscarParaActualizar(@Param("id") Long id);

    List<EvaluacionSalto> findAllByOrderByIdDesc();

    List<EvaluacionSalto> findByTrabajadorIdOrderByFechaEvaluacionDesc(Long trabajadorId);

    // HU16: evolución cronológica ascendente con evaluador y empresa cargados.
    @Query("SELECT e FROM EvaluacionSalto e " +
            "LEFT JOIN FETCH e.evaluador ev " +
            "LEFT JOIN FETCH ev.cargo " +
            "JOIN FETCH e.trabajador t " +
            "JOIN FETCH t.empresa " +
            "WHERE t.id = :trabajadorId " +
            "ORDER BY e.fechaEvaluacion ASC, e.id ASC")
    List<EvaluacionSalto> findEvolucionByTrabajadorId(@Param("trabajadorId") Long trabajadorId);

    // HU17/HU18: datos estrictamente acotados a una empresa y rango de fechas.
    @Query("SELECT e FROM EvaluacionSalto e " +
            "WHERE e.trabajador.empresa.id = :empresaId " +
            "AND (:fechaDesde IS NULL OR e.fechaEvaluacion >= :fechaDesde) " +
            "AND (:fechaHasta IS NULL OR e.fechaEvaluacion <= :fechaHasta) " +
            "ORDER BY e.fechaEvaluacion ASC, e.id ASC")
    List<EvaluacionSalto> buscarPorEmpresaYPeriodo(@Param("empresaId") Long empresaId,
                                                   @Param("fechaDesde") LocalDate fechaDesde,
                                                   @Param("fechaHasta") LocalDate fechaHasta);

    // HU17/HU18: datos de todas las empresas autorizadas al médico.
    @Query("SELECT e FROM EvaluacionSalto e " +
            "WHERE e.trabajador.empresa.id IN :empresaIds " +
            "AND (:fechaDesde IS NULL OR e.fechaEvaluacion >= :fechaDesde) " +
            "AND (:fechaHasta IS NULL OR e.fechaEvaluacion <= :fechaHasta) " +
            "ORDER BY e.fechaEvaluacion ASC, e.id ASC")
    List<EvaluacionSalto> buscarPorEmpresasYPeriodo(@Param("empresaIds") Collection<Long> empresaIds,
                                                     @Param("fechaDesde") LocalDate fechaDesde,
                                                     @Param("fechaHasta") LocalDate fechaHasta);

    // HU18: evaluaciones registradas hoy dentro de las empresas autorizadas.
    @Query("SELECT COUNT(e) FROM EvaluacionSalto e " +
            "WHERE e.trabajador.empresa.id IN :empresaIds " +
            "AND FUNCTION('DATE', e.fechaRegistro) = CURRENT_DATE")
    Long contarEvaluacionesHoyPorEmpresas(@Param("empresaIds") Collection<Long> empresaIds);

    // Filtro para el Dashboard del Médico
    @Query("SELECT e FROM EvaluacionSalto e WHERE e.trabajador.empresa.id = :empresaId " +
    	       "AND (:trabajadorId IS NULL OR e.trabajador.id = :trabajadorId) " +
    	       "AND (:fechaDesde IS NULL OR e.fechaEvaluacion >= :fechaDesde) " +
    	       "AND (:fechaHasta IS NULL OR e.fechaEvaluacion <= :fechaHasta) " +
    	       "AND (:estado IS NULL OR e.estado = :estado) " +
    	       "ORDER BY e.fechaEvaluacion DESC")
    	List<EvaluacionSalto> filtrarPorEmpresaYEstado(@Param("empresaId") Long empresaId,
    	        @Param("trabajadorId") Long trabajadorId, @Param("fechaDesde") LocalDate fechaDesde,
    	        @Param("fechaHasta") LocalDate fechaHasta, @Param("estado") EstadoEvaluacion estado);

    //Consultas Estadísticas
    @Query("SELECT AVG(e.alturaSaltoCm) FROM EvaluacionSalto e WHERE e.trabajador.empresa.id = :empresaId")
    Double calcularAlturaPromedioPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT MIN(e.alturaSaltoCm) FROM EvaluacionSalto e WHERE e.trabajador.empresa.id = :empresaId")
    Double calcularAlturaMinimaPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT MAX(e.alturaSaltoCm) FROM EvaluacionSalto e WHERE e.trabajador.empresa.id = :empresaId")
    Double calcularAlturaMaximaPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT COUNT(e) FROM EvaluacionSalto e WHERE e.trabajador.empresa.id = :empresaId")
    Long contarEvaluacionesPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT COUNT(e) FROM EvaluacionSalto e WHERE e.trabajador.empresa.id = :empresaId AND e.clasificacionRendimiento = :clasificacion")
    Long contarPorClasificacion(@Param("empresaId") Long empresaId, @Param("clasificacion") ClasificacionSalto clasificacion);

    @Query("SELECT COUNT(e) FROM EvaluacionSalto e WHERE e.estado = :estado")
    Long contarPorEstado(@Param("estado") EstadoEvaluacion estado);

    @Query("SELECT COUNT(e) FROM EvaluacionSalto e WHERE FUNCTION('DATE', e.fechaRegistro) = CURRENT_DATE")
    Long contarEvaluacionesHoy();


    @Query("SELECT e FROM EvaluacionSalto e WHERE e.trabajador.id = :trabajadorId ORDER BY e.fechaEvaluacion DESC LIMIT 1")
    EvaluacionSalto encontrarUltimaEvaluacionSalto(@Param("trabajadorId") Long trabajadorId);

    @Query("SELECT AVG(e.alturaSaltoCm) FROM EvaluacionSalto e WHERE e.trabajador.id = :trabajadorId")
    Double calcularAlturaPromedioTrabajador(@Param("trabajadorId") Long trabajadorId);

    @Query("SELECT COUNT(e) FROM EvaluacionSalto e WHERE e.trabajador.id = :trabajadorId")
    Long contarEvaluacionesTrabajador(@Param("trabajadorId") Long trabajadorId);
}
