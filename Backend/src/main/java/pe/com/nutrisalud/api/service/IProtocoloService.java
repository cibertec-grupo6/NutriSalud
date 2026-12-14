package pe.com.nutrisalud.api.service;

import pe.com.nutrisalud.api.model.dto.request.ProtocoloRequest;
import pe.com.nutrisalud.api.model.dto.request.ProtocoloVersionRequest;
import pe.com.nutrisalud.api.model.dto.response.ProtocoloResponse;
import pe.com.nutrisalud.api.model.dto.response.ProtocoloVersionResponse;

import java.util.List;

public interface IProtocoloService {
    ProtocoloResponse crearProtocolo(ProtocoloRequest request);
    List<ProtocoloResponse> listarProtocolos();
    ProtocoloResponse obtenerProtocolo(Long protocoloId);

    ProtocoloVersionResponse crearVersion(Long protocoloId, ProtocoloVersionRequest request);
    ProtocoloVersionResponse obtenerVersion(Long versionId);
    List<ProtocoloVersionResponse> listarVersionesAprobadas();
    ProtocoloVersionResponse aprobarVersion(Long versionId, String correoAprobador);
}