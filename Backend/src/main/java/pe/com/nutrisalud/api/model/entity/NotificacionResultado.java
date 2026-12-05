package pe.com.nutrisalud.api.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.*;
import pe.com.nutrisalud.api.model.enums.EstadoNotificacion;

@Entity
@Table(name = "notificacion_resultado", indexes = @Index(name = "idx_notificacion_evaluacion", columnList = "tipo_evaluacion,evaluacion_id"))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificacionResultado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tipo_evaluacion", nullable = false)
    private String tipoEvaluacion;

    @Column(name = "evaluacion_id", nullable = false)
    private Long evaluacionId;

    @Column(nullable = false)
    private String destinatario;

    @Column(nullable = false)
    private LocalDateTime fechaIntento;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoNotificacion estado;

    private String error;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "solicitante_id", nullable = false)
    private Usuario solicitante;
}
