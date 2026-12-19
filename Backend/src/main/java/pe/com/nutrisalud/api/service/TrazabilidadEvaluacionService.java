package pe.com.nutrisalud.api.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;
import pe.com.nutrisalud.api.model.dto.response.EventoTrazabilidadResponse;
import pe.com.nutrisalud.api.model.dto.response.TrazabilidadEvaluacionResponse;
import pe.com.nutrisalud.api.model.entity.*;
import pe.com.nutrisalud.api.model.enums.TipoEvaluacion;
import pe.com.nutrisalud.api.repository.*;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@PreAuthorize("hasRole('MEDICO')")
public class TrazabilidadEvaluacionService {

    private final IEvaluacionIMCRepository imcRepository;
    private final IEvaluacionSaltoRepository saltoRepository;
    private final ICorreccionEvaluacionRepository correccionRepository;
    private final IMedicoEmpresaService medicoEmpresaService;
    private final JsonMapper jsonMapper;

    public TrazabilidadEvaluacionResponse consultarIMC(Long id) {

        EvaluacionIMC e = imcRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Evaluación IMC no encontrada"));

        validarAcceso(e.getTrabajador());

        return construirRespuesta(
            id,
            TipoEvaluacion.IMC,
            e.getTrabajador(),
            e.getEvaluador(),
            e.getFechaRegistro(),
            Map.of(
                "pesoKg", e.getPesoKg(),
                "tallaM", e.getTallaM(),
                "imcCalculado", e.getImcCalculado(),
                "clasificacion", e.getClasificacion().name()
            )
        );
    }

    public TrazabilidadEvaluacionResponse consultarSalto(Long id) {

        EvaluacionSalto e = saltoRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Evaluación de salto no encontrada"));

        validarAcceso(e.getTrabajador());

        return construirRespuesta(
            id,
            TipoEvaluacion.SALTO_VERTICAL,
            e.getTrabajador(),
            e.getEvaluador(),
            e.getFechaRegistro(),
            Map.of(
                "alcanceReposoCm", e.getAlcanceReposoCm(),
                "alcanceSaltoCm", e.getAlcanceSaltoCm(),
                "alturaSaltoCm", e.getAlturaSaltoCm(),
                "clasificacion", e.getClasificacionRendimiento().name()
            )
        );
    }

    private void validarAcceso(Trabajador trabajador) {

        String correo = SecurityContextHolder.getContext()
            .getAuthentication().getName();

        medicoEmpresaService.validarAcceso(
            correo, trabajador.getEmpresa().getId()
        );
    }

    private TrazabilidadEvaluacionResponse construirRespuesta(
            Long id,
            TipoEvaluacion tipo,
            Trabajador trabajador,
            Usuario evaluador,
            LocalDateTime fechaRegistro,
            Map<String, Object> valoresActuales) {

        List<CorreccionEvaluacion> correcciones =
            correccionRepository
                .findByTipoEvaluacionAndEvaluacionIdOrderByFechaCorreccionAscIdAsc(
                    tipo, id
                );

        List<EventoTrazabilidadResponse> eventos = new ArrayList<>();

        Map<String, Object> valoresIniciales =
            correcciones.isEmpty()
                ? valoresActuales
                : leerValores(correcciones.get(0).getValoresAnteriores());

        eventos.add(new EventoTrazabilidadResponse(
            "REGISTRO_INICIAL",
            fechaRegistro,
            nombreUsuario(evaluador),
            null,
            null,
            valoresIniciales
        ));

        for (CorreccionEvaluacion c : correcciones) {

            eventos.add(new EventoTrazabilidadResponse(
                "CORRECCION",
                c.getFechaCorreccion(),
                nombreUsuario(c.getUsuario()),
                c.getMotivo(),
                leerValores(c.getValoresAnteriores()),
                leerValores(c.getValoresNuevos())
            ));
        }

        return new TrazabilidadEvaluacionResponse(
            id,
            tipo.name(),
            trabajador.getNombres() + " " + trabajador.getApellidos(),
            eventos
        );
    }

    private Map<String, Object> leerValores(String json) {

        if (json == null || json.isBlank()) {
            return null;
        }

        return jsonMapper.readValue(
            json, new TypeReference<Map<String, Object>>() {}
        );
    }

    private String nombreUsuario(Usuario usuario) {

        if (usuario == null) {
            return null;
        }

        return usuario.getNombres() + " " + usuario.getApellidos();
    }
}