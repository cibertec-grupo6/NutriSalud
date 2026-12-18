package pe.com.nutrisalud.api.model.entity;

import jakarta.persistence.*;
import lombok.*;
import pe.com.nutrisalud.api.model.enums.CategoriaEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.ResultadoEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.TipoEventoAuditoria;

import java.time.LocalDateTime;

/**
 * HU26 - Evento de acceso o de administración de cuentas.
 *
 * Restricción de seguridad: esta tabla nunca guarda contraseñas, tokens de sesión
 * ni resultados médicos. Solo identificadores de cuenta, responsable, fecha,
 * tipo de evento, resultado y un detalle breve.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(
        name = "evento_auditoria",
        indexes = {
                @Index(name = "idx_evento_auditoria_fecha", columnList = "fecha_evento"),
                @Index(name = "idx_evento_auditoria_cuenta", columnList = "cuenta_correo")
        })
public class EventoAuditoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "categoria", nullable = false, length = 20)
    private CategoriaEventoAuditoria categoria;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_evento", nullable = false, length = 40)
    private TipoEventoAuditoria tipoEvento;

    @Enumerated(EnumType.STRING)
    @Column(name = "resultado", nullable = false, length = 10)
    private ResultadoEventoAuditoria resultado;

    @Column(name = "fecha_evento", nullable = false)
    private LocalDateTime fechaEvento;

    /** Correo de la cuenta relacionada con el evento (puede venir vacío si no se conoce). */
    @Column(name = "cuenta_correo", length = 100)
    private String cuentaCorreo;

    /** Id de la cuenta relacionada, solo cuando la cuenta existe. */
    @Column(name = "cuenta_id")
    private Long cuentaId;

    /** Correo de quien realizó el cambio administrativo (o SISTEMA). Vacío en eventos de acceso. */
    @Column(name = "responsable_correo", length = 100)
    private String responsableCorreo;

    @Column(name = "detalle", length = 255)
    private String detalle;
}
