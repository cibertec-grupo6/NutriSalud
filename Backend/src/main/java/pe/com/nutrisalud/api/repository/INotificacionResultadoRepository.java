package pe.com.nutrisalud.api.repository;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import pe.com.nutrisalud.api.model.entity.NotificacionResultado;
public interface INotificacionResultadoRepository extends JpaRepository<NotificacionResultado, Long> {
    List<NotificacionResultado> findByTipoEvaluacionAndEvaluacionIdOrderByIdDesc(String tipoEvaluacion, Long evaluacionId);
}
