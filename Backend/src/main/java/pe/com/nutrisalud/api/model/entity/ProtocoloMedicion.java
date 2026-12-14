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
    name = "protocolo_medicion",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_medicion_codigo",
            columnNames = {"protocolo_version_id", "codigo"}
        ),
        @UniqueConstraint(
            name = "uk_medicion_orden",
            columnNames = {"protocolo_version_id", "orden"}
        )
    }
)
public class ProtocoloMedicion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "protocolo_version_id", nullable = false)
    private ProtocoloVersion protocoloVersion;

    @Column(nullable = false, length = 50)
    private String codigo;

    @Column(nullable = false, length = 150)
    private String nombre;

    @Column(nullable = false, length = 30)
    private String unidad;

    @Column(name = "tipo_dato", nullable = false, length = 30)
    @Builder.Default
    private String tipoDato = "DECIMAL";

    @Column(nullable = false)
    @Builder.Default
    private Boolean obligatoria = true;

    @Column(nullable = false)
    @Builder.Default
    private Integer orden = 1;
}
