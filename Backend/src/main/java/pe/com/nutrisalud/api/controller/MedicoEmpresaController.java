package pe.com.nutrisalud.api.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import pe.com.nutrisalud.api.model.dto.request.AsignarEmpresasRequest;
import pe.com.nutrisalud.api.model.dto.response.EmpresaResponse;
import pe.com.nutrisalud.api.service.IMedicoEmpresaService;

import java.util.List;

@RestController
@RequestMapping("/api/medicos")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class MedicoEmpresaController {

    private final IMedicoEmpresaService medicoEmpresaService;

    @GetMapping("/{medicoId}/empresas")
    public ResponseEntity<List<EmpresaResponse>> listarEmpresasAsignadas(@PathVariable Long medicoId) {
        return ResponseEntity.ok(medicoEmpresaService.listarEmpresasAsignadas(medicoId));
    }

    @PostMapping("/{medicoId}/empresas")
    public ResponseEntity<List<EmpresaResponse>> asignarEmpresas(
            @PathVariable Long medicoId,
            @Valid @RequestBody AsignarEmpresasRequest request) {
        return ResponseEntity.ok(medicoEmpresaService.asignarEmpresas(medicoId, request.getEmpresaIds()));
    }

    @DeleteMapping("/{medicoId}/empresas/{empresaId}")
    public ResponseEntity<Void> quitarEmpresa(
            @PathVariable Long medicoId,
            @PathVariable Long empresaId) {
        medicoEmpresaService.quitarEmpresa(medicoId, empresaId);
        return ResponseEntity.noContent().build();
    }
}
