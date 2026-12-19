package pe.com.nutrisalud.api.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import pe.com.nutrisalud.api.repository.IEnvioResultadoIMCRepository;
import pe.com.nutrisalud.api.model.dto.response.NotificacionResultadoResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.com.nutrisalud.api.model.dto.response.GestionNotificacionResponse;
import pe.com.nutrisalud.api.model.entity.Trabajador;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.EstadoEvaluacion;
import pe.com.nutrisalud.api.repository.IEvaluacionIMCRepository;
import pe.com.nutrisalud.api.repository.IEvaluacionSaltoRepository;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ConsultaNotificacionesService {
    private final IEvaluacionIMCRepository imcRepository;
    private final IEvaluacionSaltoRepository saltoRepository;
    private final NotificacionResultadoService notificaciones;
    private final IEnvioResultadoIMCRepository enviosImc;

    public List<GestionNotificacionResponse> consultar(boolean incluirMediciones) {
        List<GestionNotificacionResponse> resultados = new ArrayList<>();
        for (var e : imcRepository.findAllByOrderByIdDesc()) {
            var datos = incluirMediciones ? Map.of(
                    "Peso (kg)", String.valueOf(e.getPesoKg()),
                    "Talla (m)", String.valueOf(e.getTallaM()),
                    "IMC", String.valueOf(e.getImcCalculado()),
                    "Clasificacion", String.valueOf(e.getClasificacion())) : Map.<String, String>of();
            resultados.add(respuesta(e.getId(), "IMC", e.getTrabajador(), e.getFechaEvaluacion(),
                    e.getEstado(), e.getAprobador(), e.getFechaAprobacion(), datos));
        }
        for (var e : saltoRepository.findAllByOrderByIdDesc()) {
            var datos = incluirMediciones ? Map.of(
                    "Alcance en reposo (cm)", String.valueOf(e.getAlcanceReposoCm()),
                    "Alcance con salto (cm)", String.valueOf(e.getAlcanceSaltoCm()),
                    "Altura (cm)", String.valueOf(e.getAlturaSaltoCm()),
                    "Clasificacion", String.valueOf(e.getClasificacionRendimiento())) : Map.<String, String>of();
            resultados.add(respuesta(e.getId(), "SALTO_VERTICAL", e.getTrabajador(), e.getFechaEvaluacion(),
                    e.getEstado(), e.getAprobador(), e.getFechaAprobacion(), datos));
        }
        resultados.sort(Comparator.comparing(GestionNotificacionResponse::fechaEvaluacion).reversed()
                .thenComparing(GestionNotificacionResponse::tipo)
                .thenComparing(GestionNotificacionResponse::evaluacionId, Comparator.reverseOrder()));
        return resultados;
    }

    private List<NotificacionResultadoResponse> historial(String tipo, Long id) {
        if (!"IMC".equals(tipo)) return notificaciones.historial(tipo, id);
        return enviosImc.findAllByEvaluacion_IdOrderByFechaIntentoDescIdDesc(id).stream()
                .map(n -> new NotificacionResultadoResponse(n.getId(), n.getDestinatario(),
                        n.getFechaIntento(), n.getEstado().name(), n.getDetalleError(),
                        n.getMedico().getNombres() + " " + n.getMedico().getApellidos()))
                .toList();
    }

    private GestionNotificacionResponse respuesta(Long id, String tipo, Trabajador trabajador,
            LocalDate fecha, EstadoEvaluacion estado, Usuario aprobador, LocalDateTime fechaAprobacion,
            Map<String, String> mediciones) {
        return new GestionNotificacionResponse(id, tipo,
                trabajador.getNombres() + " " + trabajador.getApellidos(), trabajador.getDocumentoIdentidad(),
                trabajador.getEmpresa().getRazonSocial(), trabajador.getCorreo(), fecha, estado,
                aprobador == null ? null : aprobador.getNombres() + " " + aprobador.getApellidos(),
                fechaAprobacion, mediciones, historial(tipo, id));
    }
}
