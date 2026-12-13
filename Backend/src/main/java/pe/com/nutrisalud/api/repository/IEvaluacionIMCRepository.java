package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.com.nutrisalud.api.model.entity.EvaluacionIMC;
import pe.com.nutrisalud.api.model.enums.ClasificacionIMC;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;


import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;


public interface IEvaluacionIMCRepository extends JpaRepository<EvaluacionIMC, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM EvaluacionIMC e WHERE e.id = :id")
    java.util.Optional<EvaluacionIMC> buscarParaActualizar(@Param("id") Long id);


   
	
	@Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM EvaluacionIMC e WHERE e.id = :id")
    Optional<EvaluacionIMC> buscarPorIdConBloqueo(@Param("id") Long id);
	
	
	
	List<EvaluacionIMC> findAllByOrderByIdDesc();

    // Metodo para ver el historial del IMC del trabajador
    List<EvaluacionIMC> findByTrabajadorIdOrderByFechaEvaluacionDesc(Long trabajadorId);

    // HU16: evolución cronológica ascendente con evaluador y empresa cargados.
    @Query("SELECT e FROM EvaluacionIMC e " +
            "LEFT JOIN FETCH e.evaluador ev " +
            "LEFT JOIN FETCH ev.cargo " +
            "JOIN FETCH e.trabajador t " +
            "JOIN FETCH t.empresa " +
            "WHERE t.id = :trabajadorId " +
            "ORDER BY e.fechaEvaluacion ASC, e.id ASC")
    List<EvaluacionIMC> findEvolucionByTrabajadorId(@Param("trabajadorId") Long trabajadorId);

    // HU17/HU18: datos estrictamente acotados a una empresa y rango de fechas.
    @Query("SELECT e FROM EvaluacionIMC e " +
            "WHERE e.trabajador.empresa.id = :empresaId " +
            "AND (:fechaDesde IS NULL OR e.fechaEvaluacion >= :fechaDesde) " +
            "AND (:fechaHasta IS NULL OR e.fechaEvaluacion <= :fechaHasta) " +
            "ORDER BY e.fechaEvaluacion ASC, e.id ASC")
    List<EvaluacionIMC> buscarPorEmpresaYPeriodo(@Param("empresaId") Long empresaId,
                                                 @Param("fechaDesde") LocalDate fechaDesde,
                                                 @Param("fechaHasta") LocalDate fechaHasta);

    // HU17/HU18: datos de todas las empresas autorizadas al médico.
    @Query("SELECT e FROM EvaluacionIMC e " +
            "WHERE e.trabajador.empresa.id IN :empresaIds " +
            "AND (:fechaDesde IS NULL OR e.fechaEvaluacion >= :fechaDesde) " +
            "AND (:fechaHasta IS NULL OR e.fechaEvaluacion <= :fechaHasta) " +
            "ORDER BY e.fechaEvaluacion ASC, e.id ASC")
    List<EvaluacionIMC> buscarPorEmpresasYPeriodo(@Param("empresaIds") Collection<Long> empresaIds,
                                                  @Param("fechaDesde") LocalDate fechaDesde,
                                                  @Param("fechaHasta") LocalDate fechaHasta);

    // HU18: evaluaciones registradas hoy dentro de las empresas autorizadas.
    @Query("SELECT COUNT(e) FROM EvaluacionIMC e " +
            "WHERE e.trabajador.empresa.id IN :empresaIds " +
            "AND FUNCTION('DATE', e.fechaRegistro) = CURRENT_DATE")
    Long contarEvaluacionesHoyPorEmpresas(@Param("empresaIds") Collection<Long> empresaIds);

    // Filtro para el Dashboard del Médico
    @Query("SELECT e FROM EvaluacionIMC e WHERE e.trabajador.empresa.id = :empresaId " +
    	       "AND (:trabajadorId IS NULL OR e.trabajador.id = :trabajadorId) " +
    	       "AND (:fechaDesde IS NULL OR e.fechaEvaluacion >= :fechaDesde) " +
    	       "AND (:fechaHasta IS NULL OR e.fechaEvaluacion <= :fechaHasta) " +
    	       "AND (:estado IS NULL OR e.estado = :estado) " +
    	       "ORDER BY e.fechaEvaluacion DESC")
    	List<EvaluacionIMC> filtrarPorEmpresaYEstado(@Param("empresaId") Long empresaId,
    	        @Param("trabajadorId") Long trabajadorId, @Param("fechaDesde") LocalDate fechaDesde,
    	        @Param("fechaHasta") LocalDate fechaHasta, @Param("estado") EstadoEvaluacion estado);

    @Query("SELECT AVG(e.imcCalculado) FROM EvaluacionIMC e WHERE e.trabajador.empresa.id = :empresaId")
    Double calcularIMCPromedioPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT MIN(e.imcCalculado) FROM EvaluacionIMC e WHERE e.trabajador.empresa.id = :empresaId")
    Double calcularIMCMinimoPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT MAX(e.imcCalculado) FROM EvaluacionIMC e WHERE e.trabajador.empresa.id = :empresaId")
    Double calcularIMCMaximoPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT COUNT(e) FROM EvaluacionIMC e WHERE e.trabajador.empresa.id = :empresaId")
    Long contarEvaluacionesPorEmpresa(@Param("empresaId") Long empresaId);

    @Query("SELECT COUNT(e) FROM EvaluacionIMC e WHERE e.trabajador.empresa.id = :empresaId AND e.clasificacion = :clasificacion")
    Long contarPorClasificacion(@Param("empresaId") Long empresaId, @Param("clasificacion") ClasificacionIMC clasificacion);


    @Query("SELECT COUNT(e) FROM EvaluacionIMC e WHERE e.estado = :estado")
    Long contarPorEstado(@Param("estado") EstadoEvaluacion estado);

    @Query("SELECT COUNT(e) FROM EvaluacionIMC e WHERE FUNCTION('DATE', e.fechaRegistro) = CURRENT_DATE")
    Long contarEvaluacionesHoy();

    // Para el último IMC del trabajador
    @Query("SELECT e FROM EvaluacionIMC e WHERE e.trabajador.id = :trabajadorId ORDER BY e.fechaEvaluacion DESC LIMIT 1")
    EvaluacionIMC encontrarUltimaEvaluacionIMC(@Param("trabajadorId") Long trabajadorId);

    @Query("SELECT AVG(e.imcCalculado) FROM EvaluacionIMC e WHERE e.trabajador.id = :trabajadorId")
    Double calcularIMCPromedioTrabajador(@Param("trabajadorId") Long trabajadorId);

    @Query("SELECT COUNT(e) FROM EvaluacionIMC e WHERE e.trabajador.id = :trabajadorId")
    Long contarEvaluacionesTrabajador(@Param("trabajadorId") Long trabajadorId);
}
