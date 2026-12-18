package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pe.com.nutrisalud.api.model.enums.CategoriaEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.ResultadoEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.TipoEventoAuditoria;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventoAuditoriaResponse {
    private Long id;
    private CategoriaEventoAuditoria categoria;
    private TipoEventoAuditoria tipoEvento;
    private String descripcionTipo;
    private ResultadoEventoAuditoria resultado;
    private LocalDateTime fechaEvento;
    private String cuentaCorreo;
    private Long cuentaId;
    private String responsableCorreo;
    private String detalle;
}
