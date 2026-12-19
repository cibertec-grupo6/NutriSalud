package pe.com.nutrisalud.api.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.com.nutrisalud.api.model.dto.response.*;
import pe.com.nutrisalud.api.repository.*;
import pe.com.nutrisalud.api.service.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/trazabilidad")
@PreAuthorize("hasRole('MEDICO')")
public class TrazabilidadConsolidadaController {
    private final IMedicoEmpresaService acceso;
    private final IEvaluacionIMCRepository imc;
    private final IEvaluacionSaltoRepository salto;
    private final TrazabilidadEvaluacionService trazabilidad;

    public record Fila(Long evaluacionId, String tipoEvaluacion, String trabajador,
                       EventoTrazabilidadResponse evento) {}

    @GetMapping
    @Transactional(readOnly = true)
    public List<Fila> consultar(@RequestParam Long empresaId,
            @RequestParam(required = false) Long trabajadorId,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String evento,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        acceso.validarAcceso(SecurityContextHolder.getContext().getAuthentication().getName(), empresaId);
        if ((tipo != null && !List.of("IMC", "SALTO_VERTICAL").contains(tipo)) ||
            (evento != null && !List.of("REGISTRO_INICIAL", "CORRECCION").contains(evento)) ||
            (desde != null && hasta != null && desde.isAfter(hasta))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filtros inválidos");
        }
        List<Fila> filas = new ArrayList<>();
        if (tipo == null || tipo.equals("IMC")) {
            for (var e : imc.filtrarPorEmpresaYEstado(empresaId, trabajadorId, null, null, null))
                agregar(filas, trazabilidad.consultarIMC(e.getId()), evento, desde, hasta);
        }
        if (tipo == null || tipo.equals("SALTO_VERTICAL")) {
            for (var e : salto.filtrarPorEmpresaYEstado(empresaId, trabajadorId, null, null, null))
                agregar(filas, trazabilidad.consultarSalto(e.getId()), evento, desde, hasta);
        }
        filas.sort(Comparator.comparing((Fila f) -> f.evento().fechaHora(),
                Comparator.nullsLast(Comparator.<LocalDateTime>reverseOrder()))
                .thenComparing(Fila::tipoEvaluacion).thenComparing(Fila::evaluacionId));
        return filas;
    }

    private void agregar(List<Fila> filas, TrazabilidadEvaluacionResponse h, String tipo,
                         LocalDate desde, LocalDate hasta) {
        for (var e : h.eventos()) {
            if (tipo != null && !tipo.equals(e.tipoEvento())) continue;
            LocalDate fecha = e.fechaHora() == null ? null : e.fechaHora().toLocalDate();
            if (desde != null && (fecha == null || fecha.isBefore(desde))) continue;
            if (hasta != null && (fecha == null || fecha.isAfter(hasta))) continue;
            filas.add(new Fila(h.evaluacionId(), h.tipoEvaluacion(), h.trabajador(), e));
        }
    }
    @org.springframework.web.bind.annotation.ExceptionHandler(ResponseStatusException.class)
    public org.springframework.http.ResponseEntity<?> manejarErrorTrazabilidad(ResponseStatusException ex) {
        return org.springframework.http.ResponseEntity.status(ex.getStatusCode()).body(ex.getBody());
    }

}
