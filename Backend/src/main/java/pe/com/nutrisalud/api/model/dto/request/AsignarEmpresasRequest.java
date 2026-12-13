package pe.com.nutrisalud.api.model.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class AsignarEmpresasRequest {

    @NotEmpty(message = "Debe indicar al menos una empresa")
    private List<Long> empresaIds;
}
