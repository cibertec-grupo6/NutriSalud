package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.com.nutrisalud.api.model.entity.MedicoEmpresa;

import java.util.List;
import java.util.Optional;

public interface IMedicoEmpresaRepository extends JpaRepository<MedicoEmpresa, Long> {

    Optional<MedicoEmpresa> findByMedicoIdAndEmpresaId(Long medicoId, Long empresaId);

    List<MedicoEmpresa> findByMedicoId(Long medicoId);

    boolean existsByMedicoIdAndEmpresaIdAndActivoTrue(Long medicoId, Long empresaId);

    @Query("""
            SELECT me
            FROM MedicoEmpresa me
            JOIN FETCH me.empresa
            WHERE me.medico.id = :medicoId
              AND me.activo = true
            ORDER BY me.empresa.razonSocial ASC
            """)
    List<MedicoEmpresa> findActivasConEmpresa(@Param("medicoId") Long medicoId);

    @Query("""
            SELECT me.empresa.id
            FROM MedicoEmpresa me
            WHERE me.medico.id = :medicoId
              AND me.activo = true
            """)
    List<Long> findEmpresaIdsByMedicoId(@Param("medicoId") Long medicoId);

    @Query("""
            SELECT me.empresa.id
            FROM MedicoEmpresa me
            WHERE me.medico.correo = :correo
              AND me.activo = true
            """)
    List<Long> findEmpresaIdsByMedicoCorreo(@Param("correo") String correo);
}
