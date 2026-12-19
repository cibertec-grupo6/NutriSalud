package pe.com.nutrisalud.api.controller;

import jakarta.validation.Valid;
import pe.com.nutrisalud.api.model.dto.response.TrazabilidadEvaluacionResponse;
import pe.com.nutrisalud.api.service.TrazabilidadEvaluacionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import pe.com.nutrisalud.api.model.dto.request.EvaluacionSaltoRequest;
import pe.com.nutrisalud.api.model.dto.response.EvaluacionSaltoResponse;
import pe.com.nutrisalud.api.service.IEvaluacionSaltoService;

import java.util.List;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/evaluaciones/salto")
public class EvaluacionSaltoController {
	private final TrazabilidadEvaluacionService trazabilidadService;
    private final IEvaluacionSaltoService evaluacionSaltoService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ENFERMERA', 'MEDICO')")
    public ResponseEntity<List<EvaluacionSaltoResponse>> listarEvaluaciones() {
        return ResponseEntity.ok(evaluacionSaltoService.listarTodas());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ENFERMERA', 'MEDICO')")
    public ResponseEntity<EvaluacionSaltoResponse> obtenerEvaluacion(@PathVariable Long id) {
        return ResponseEntity.ok(evaluacionSaltoService.obtenerPorId(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ENFERMERA')")
    public ResponseEntity<EvaluacionSaltoResponse> registrarEvaluacion(@Valid @RequestBody EvaluacionSaltoRequest request) {
        String correoEvaluador = SecurityContextHolder.getContext().getAuthentication().getName();
        EvaluacionSaltoResponse respuesta = evaluacionSaltoService.registrarYCalcularSalto(request, correoEvaluador);
        return new ResponseEntity<>(respuesta, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ENFERMERA')")
    public ResponseEntity<EvaluacionSaltoResponse> actualizarEvaluacion(@PathVariable Long id,
                                                                        @Valid @RequestBody EvaluacionSaltoRequest request) {
    	String correo = SecurityContextHolder.getContext().getAuthentication().getName();
    	return ResponseEntity.ok(evaluacionSaltoService.actualizarSalto(id, request, correo));
    }

    @PutMapping("/{id}/aprobar")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<EvaluacionSaltoResponse> aprobarEvaluacion(@PathVariable Long id) {
        String correoMedico = SecurityContextHolder.getContext().getAuthentication().getName();
        EvaluacionSaltoResponse respuesta = evaluacionSaltoService.aprobarEvaluacion(id, correoMedico);
        return ResponseEntity.ok(respuesta);
    }

    

    @GetMapping("/{id}/consulta")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<EvaluacionSaltoResponse> consultarEvaluacion(@PathVariable Long id, @RequestParam Long trabajadorId) {
        return ResponseEntity.ok(
                evaluacionSaltoService.consultarEvaluacion(id, trabajadorId));
    }
    
    @PutMapping("/{id}/enviar")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<EvaluacionSaltoResponse> enviarEvaluacion(@PathVariable Long id) {
        String correoMedico = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(evaluacionSaltoService.enviarEvaluacion(id, correoMedico));
    }

    // HU25 - Consultar trazabilidad de salto vertical
    @GetMapping("/{id}/trazabilidad")
    @PreAuthorize("hasRole('MEDICO')")
    public TrazabilidadEvaluacionResponse consultarTrazabilidad(
            @PathVariable Long id) {

        return trazabilidadService.consultarSalto(id);
    }

}
