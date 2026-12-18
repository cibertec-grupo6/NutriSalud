package pe.com.nutrisalud.api.model.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pe.com.nutrisalud.api.model.enums.CategoriaEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.TipoEventoAuditoria;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TipoEventoAuditoriaResponse {
    private TipoEventoAuditoria tipo;
    private String descripcion;
    private CategoriaEventoAuditoria categoria;
}
