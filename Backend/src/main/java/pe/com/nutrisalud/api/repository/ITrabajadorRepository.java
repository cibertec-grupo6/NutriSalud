package pe.com.nutrisalud.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.com.nutrisalud.api.model.entity.Trabajador;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ITrabajadorRepository extends JpaRepository<Trabajador, Long> {

    //Verificar si el documento esta registrado
    boolean existsByDocumentoIdentidad(String documentoIdentidad);
    Optional<Trabajador> findByDocumentoIdentidad(String documentoIdentidad);

    List<Trabajador> findByEmpresaIdOrderByApellidosAscNombresAsc(Long empresaId);

    List<Trabajador> findByEmpresaIdInOrderByApellidosAscNombresAsc(Collection<Long> empresaIds);

    long countByEmpresaId(Long empresaId);

    long countByEmpresaIdIn(Collection<Long> empresaIds);
}
