package pe.com.nutrisalud.api.model.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class ProtocoloVersionRequest {

    @NotEmpty(message = "Debe registrar al menos una medición requerida")
    @Valid
    private List<ProtocoloMedicionRequest> mediciones;

    @NotEmpty(message = "Debe registrar al menos una fórmula de cálculo")
    @Valid
    private List<ProtocoloFormulaRequest> formulas;
}