package pe.com.nutrisalud.api.model.entity;

import jakarta.persistence.*;
import lombok.*;
import pe.com.nutrisalud.api.model.enums.EstadoProtocoloVersion;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(
    name = "protocolo_version",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_protocolo_version",
            columnNames = {"protocolo_id", "numero_version"}
        )
    }
)
public class ProtocoloVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "protocolo_id", nullable = false)
    private ProtocoloEvaluacion protocolo;

    @Column(name = "numero_version", nullable = false)
    private Integer numeroVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private EstadoProtocoloVersion estado = EstadoProtocoloVersion.BORRADOR;

    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;

    @Column(name = "fecha_aprobacion")
    private LocalDateTime fechaAprobacion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aprobador_id")
    private Usuario aprobador;

    @OneToMany(mappedBy = "protocoloVersion",
            cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @Builder.Default
    private List<ProtocoloMedicion> mediciones = new ArrayList<>();

    @OneToMany(mappedBy = "protocoloVersion",
            cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @Builder.Default
    private List<ProtocoloFormula> formulas = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        if (fechaCreacion == null) {
            fechaCreacion = LocalDateTime.now();
        }
    }
}