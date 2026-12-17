package pe.com.nutrisalud.api.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import pe.com.nutrisalud.api.model.dto.request.ProtocoloRequest;
import pe.com.nutrisalud.api.model.dto.request.ProtocoloVersionRequest;
import pe.com.nutrisalud.api.model.dto.response.ProtocoloResponse;
import pe.com.nutrisalud.api.model.dto.response.ProtocoloVersionResponse;
import pe.com.nutrisalud.api.service.IProtocoloService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/protocolos")
public class ProtocoloController {

    private final IProtocoloService protocoloService;

    @PostMapping
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<ProtocoloResponse> crearProtocolo(@Valid @RequestBody ProtocoloRequest request) {
        return new ResponseEntity<>(protocoloService.crearProtocolo(request), HttpStatus.CREATED);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('MEDICO','ENFERMERA')")
    public ResponseEntity<List<ProtocoloResponse>> listarProtocolos() {
        return ResponseEntity.ok(protocoloService.listarProtocolos());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('MEDICO','ENFERMERA')")
    public ResponseEntity<ProtocoloResponse> obtenerProtocolo(@PathVariable Long id) {
        return ResponseEntity.ok(protocoloService.obtenerProtocolo(id));
    }

    @PostMapping("/{id}/versiones")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<ProtocoloVersionResponse> crearVersion(@PathVariable Long id,
            @Valid @RequestBody ProtocoloVersionRequest request) {
        return new ResponseEntity<>(protocoloService.crearVersion(id, request), HttpStatus.CREATED);
    }

    @GetMapping("/versiones/aprobadas")
    @PreAuthorize("hasAnyRole('MEDICO','ENFERMERA')")
    public ResponseEntity<List<ProtocoloVersionResponse>> listarVersionesAprobadas() {
        return ResponseEntity.ok(protocoloService.listarVersionesAprobadas());
    }

    @GetMapping("/versiones/{versionId}")
    @PreAuthorize("hasAnyRole('MEDICO','ENFERMERA')")
    public ResponseEntity<ProtocoloVersionResponse> obtenerVersion(@PathVariable Long versionId) {
        return ResponseEntity.ok(protocoloService.obtenerVersion(versionId));
    }

    @PutMapping("/versiones/{versionId}/aprobar")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<ProtocoloVersionResponse> aprobarVersion(@PathVariable Long versionId) {
        String correo = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(protocoloService.aprobarVersion(versionId, correo));
    }
}