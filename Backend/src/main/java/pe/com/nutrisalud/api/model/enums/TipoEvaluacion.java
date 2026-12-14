package pe.com.nutrisalud.api.model.enums;

/**
 * Tipos de evaluación soportados por el sistema y sus metadatos canónicos.
 * Se usan para que HU16 pueda exponer protocolo, fórmula y unidad de resultado
 * sin depender de textos hardcodeados en los controladores o en el frontend.
 */
public enum TipoEvaluacion {

    IMC(
            "IMC",
            "OMS",
            "IMC = peso / (talla * talla)",
            "kg/m2"
    ),

    SALTO_VERTICAL(
            "SALTO_VERTICAL",
            "Test de Sargent",
            "Altura de salto = alcance con salto - alcance en reposo",
            "cm"
    );

    private final String codigo;
    private final String protocolo;
    private final String formula;
    private final String unidadResultado;

    TipoEvaluacion(String codigo, String protocolo, String formula, String unidadResultado) {
        this.codigo = codigo;
        this.protocolo = protocolo;
        this.formula = formula;
        this.unidadResultado = unidadResultado;
    }

    public String getCodigo() {
        return codigo;
    }

    public String getProtocolo() {
        return protocolo;
    }

    public String getFormula() {
        return formula;
    }

    public String getUnidadResultado() {
        return unidadResultado;
    }

    /**
     * Acepta los valores usados por el dashboard: IMC o SALTO.
     * También acepta el nombre interno SALTO_VERTICAL.
     */
    public static TipoEvaluacion desdeParametro(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException("El parámetro 'tipo' es obligatorio. Valores permitidos: IMC, SALTO.");
        }

        return switch (valor.trim().toUpperCase()) {
            case "IMC" -> IMC;
            case "SALTO", "SALTO_VERTICAL" -> SALTO_VERTICAL;
            default -> throw new IllegalArgumentException(
                    "Tipo de evaluación no soportado: " + valor + ". Valores permitidos: IMC, SALTO.");
        };
    }
}
