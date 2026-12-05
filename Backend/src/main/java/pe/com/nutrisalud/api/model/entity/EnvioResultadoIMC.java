package pe.com.nutrisalud.api.model.entity;

import jakarta.persistence.*;
import lombok.*;
import pe.com.nutrisalud.api.model.enums.EstadoEnvioCorreo;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "envio_resultado_imc")
public class EnvioResultadoIMC {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evaluacion_imc_id", nullable = false)
    private EvaluacionIMC evaluacion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "medico_id", nullable = false)
    private Usuario medico;

    @Column(name = "destinatario", nullable = false, length = 254)
    private String destinatario;

    @Column(name = "fecha_intento", nullable = false)
    private LocalDateTime fechaIntento;

    @Column(name = "fecha_finalizacion")
    private LocalDateTime fechaFinalizacion;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    private EstadoEnvioCorreo estado;

    @Column(name = "detalle_error", length = 500)
    private String detalleError;

}