package pe.com.nutrisalud.api.model.entity;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(
    name = "protocolo_formula",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_formula_codigo",
            columnNames = {"protocolo_version_id", "codigo_indicador"}
        ),
        @UniqueConstraint(
            name = "uk_formula_orden",
            columnNames = {"protocolo_version_id", "orden"}
        )
    }
)
public class ProtocoloFormula {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "protocolo_version_id", nullable = false)
    private ProtocoloVersion protocoloVersion;

    @Column(name = "codigo_indicador", nullable = false, length = 50)
    private String codigoIndicador;

    @Column(nullable = false, length = 150)
    private String nombre;

    @Column(nullable = false, columnDefinition = "LONGTEXT")
    private String expresion;

    @Column(name = "unidad_resultado", nullable = false, length = 30)
    private String unidadResultado;

    @Column(nullable = false)
    @Builder.Default
    private Integer orden = 1;
}