package pe.com.nutrisalud.api.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import pe.com.nutrisalud.api.model.dto.request.EvaluacionIMCRequest;
import pe.com.nutrisalud.api.model.dto.response.EvaluacionIMCResponse;
import pe.com.nutrisalud.api.model.dto.response.TrazabilidadEvaluacionResponse;
import pe.com.nutrisalud.api.service.IEvaluacionIMCService;
import pe.com.nutrisalud.api.service.TrazabilidadEvaluacionService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/evaluaciones/imc")
public class EvaluacionIMCController {

    private final IEvaluacionIMCService evaluacionIMCService;
    private final TrazabilidadEvaluacionService trazabilidadService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ENFERMERA', 'MEDICO')")
    public ResponseEntity<List<EvaluacionIMCResponse>> listarEvaluaciones() {
        return ResponseEntity.ok(evaluacionIMCService.listarTodas());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ENFERMERA', 'MEDICO')")
    public ResponseEntity<EvaluacionIMCResponse> obtenerEvaluacion(@PathVariable Long id) {
        return ResponseEntity.ok(evaluacionIMCService.obtenerDetalle(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ENFERMERA')")
    public ResponseEntity<EvaluacionIMCResponse> registrarEvaluacion(
            @Valid @RequestBody EvaluacionIMCRequest request) {

        String correoEvaluador = SecurityContextHolder.getContext().getAuthentication().getName();
        EvaluacionIMCResponse respuesta = evaluacionIMCService.registrarYCalcularIMC(request, correoEvaluador);

        return new ResponseEntity<>(respuesta, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ENFERMERA')")
    public ResponseEntity<EvaluacionIMCResponse> actualizarEvaluacion(
            @PathVariable Long id,
            @Valid @RequestBody EvaluacionIMCRequest request) {

        String correo = SecurityContextHolder.getContext().getAuthentication().getName();

        return ResponseEntity.ok(evaluacionIMCService.actualizarIMC(id, request, correo));
    }

    @PutMapping("/{id}/aprobar")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<EvaluacionIMCResponse> aprobarEvaluacion(@PathVariable Long id) {

        String correoMedico = SecurityContextHolder.getContext().getAuthentication().getName();
        EvaluacionIMCResponse respuesta = evaluacionIMCService.aprobarEvaluacion(id, correoMedico);

        return ResponseEntity.ok(respuesta);
    }

    @PutMapping("/{id}/enviar")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<EvaluacionIMCResponse> enviarEvaluacion(@PathVariable Long id) {

        String correoMedico = SecurityContextHolder.getContext().getAuthentication().getName();

        return ResponseEntity.ok(evaluacionIMCService.enviarEvaluacion(id, correoMedico));
    }

    @GetMapping("/{id}/detalle")
    @PreAuthorize("hasAnyRole('MEDICO','ENFERMERA')")
    public ResponseEntity<EvaluacionIMCResponse> obtenerDetalle(@PathVariable Long id) {
        return ResponseEntity.ok(evaluacionIMCService.obtenerDetalle(id));
    }

    // HU25 - Consultar trazabilidad de evaluaciones IMC
    @GetMapping("/{id}/trazabilidad")
    @PreAuthorize("hasRole('MEDICO')")
    public TrazabilidadEvaluacionResponse consultarTrazabilidad(@PathVariable Long id) {
        return trazabilidadService.consultarIMC(id);
    }
}