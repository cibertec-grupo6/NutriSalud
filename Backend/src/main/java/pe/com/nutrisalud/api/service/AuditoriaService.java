package pe.com.nutrisalud.api.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.com.nutrisalud.api.model.dto.response.EventoAuditoriaResponse;
import pe.com.nutrisalud.api.model.dto.response.PaginaEventosAuditoriaResponse;
import pe.com.nutrisalud.api.model.entity.EventoAuditoria;
import pe.com.nutrisalud.api.model.entity.Usuario;
import pe.com.nutrisalud.api.model.enums.CategoriaEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.ResultadoEventoAuditoria;
import pe.com.nutrisalud.api.model.enums.TipoEventoAuditoria;
import pe.com.nutrisalud.api.repository.IEventoAuditoriaRepository;
import pe.com.nutrisalud.api.repository.IUsuarioRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Optional;

/**
 * HU26 - Registro automático y consulta de eventos de acceso y administración.
 *
 * Regla: los eventos se generan solos (CA01, CA02); el administrador únicamente
 * los consulta (CA03). Nunca se guardan contraseñas ni tokens.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private static final int TAMANO_MAXIMO = 100;
    private static final int LONGITUD_CORREO = 100;
    private static final int LONGITUD_DETALLE = 255;
    private static final String SISTEMA = "SISTEMA";

    private final IEventoAuditoriaRepository eventoRepo;
    private final IUsuarioRepository usuarioRepo;

    // ------------------------------------------------------------------
    // CA01 - Registro de accesos
    // ------------------------------------------------------------------

    /**
     * Registra un intento de inicio de sesión. Si no se puede guardar el evento,
     * el error se anota en el log y NO se interrumpe el inicio de sesión.
     * Solo se recibe el correo escrito: la contraseña nunca llega a este método.
     */
    public void registrarInicioSesion(String correoIntentado, boolean exitoso) {
        try {
            String correo = recortar(correoIntentado, LONGITUD_CORREO);
            Optional<Usuario> cuenta = correo == null
                    ? Optional.empty()
                    : usuarioRepo.findByCorreo(correo);

            String detalle = null;
            if (!exitoso) {
                detalle = cuenta.isPresent() ? "Contraseña incorrecta" : "Cuenta no registrada";
            }

            eventoRepo.save(EventoAuditoria.builder()
                    .categoria(CategoriaEventoAuditoria.ACCESO)
                    .tipoEvento(exitoso
                            ? TipoEventoAuditoria.INICIO_SESION_EXITOSO
                            : TipoEventoAuditoria.INICIO_SESION_FALLIDO)
                    .resultado(exitoso ? ResultadoEventoAuditoria.EXITOSO : ResultadoEventoAuditoria.FALLIDO)
                    .fechaEvento(LocalDateTime.now())
                    .cuentaCorreo(correo)
                    .cuentaId(cuenta.map(Usuario::getId).orElse(null))
                    .detalle(detalle)
                    .build());
        } catch (Exception e) {
            log.error("HU26: no se pudo registrar el evento de inicio de sesión: {}", e.getMessage());
        }
    }

    // ------------------------------------------------------------------
    // CA02 - Registro de cambios administrativos
    // ------------------------------------------------------------------

    /**
     * Registra un cambio administrativo sobre una cuenta. Se ejecuta dentro de la
     * transacción del cambio: si el evento no se puede guardar, el cambio se revierte
     * (no debe existir un cambio sin evidencia).
     */
    public void registrarCambioAdministrativo(TipoEventoAuditoria tipo, Usuario cuentaAfectada, String detalle) {
        if (tipo == null || tipo.getCategoria() != CategoriaEventoAuditoria.ADMINISTRACION) {
            throw new IllegalArgumentException("El tipo de evento no corresponde a un cambio administrativo.");
        }

        eventoRepo.save(EventoAuditoria.builder()
                .categoria(CategoriaEventoAuditoria.ADMINISTRACION)
                .tipoEvento(tipo)
                .resultado(ResultadoEventoAuditoria.EXITOSO)
                .fechaEvento(LocalDateTime.now())
                .cuentaCorreo(cuentaAfectada != null ? recortar(cuentaAfectada.getCorreo(), LONGITUD_CORREO) : null)
                .cuentaId(cuentaAfectada != null ? cuentaAfectada.getId() : null)
                .responsableCorreo(responsableActual())
                .detalle(recortar(detalle, LONGITUD_DETALLE))
                .build());
    }

    // ------------------------------------------------------------------
    // CA03 - Consulta con filtros por fecha, cuenta y tipo de evento
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public PaginaEventosAuditoriaResponse consultar(CategoriaEventoAuditoria categoria,
                                                    TipoEventoAuditoria tipo,
                                                    String cuenta,
                                                    LocalDate fechaDesde,
                                                    LocalDate fechaHasta,
                                                    int pagina,
                                                    int tamano) {
        if (fechaDesde != null && fechaHasta != null && fechaDesde.isAfter(fechaHasta)) {
            throw new IllegalArgumentException("La fecha 'desde' no puede ser posterior a la fecha 'hasta'.");
        }
        if (categoria != null && tipo != null && tipo.getCategoria() != categoria) {
            throw new IllegalArgumentException("El tipo de evento no pertenece a la categoría indicada.");
        }

        int paginaSegura = Math.max(pagina, 0);
        int tamanoSeguro = Math.min(Math.max(tamano, 1), TAMANO_MAXIMO);

        LocalDateTime desde = fechaDesde != null ? fechaDesde.atStartOfDay() : null;
        LocalDateTime hasta = fechaHasta != null ? fechaHasta.plusDays(1).atStartOfDay() : null;

        Page<EventoAuditoria> resultado = eventoRepo.buscar(
                categoria, tipo, desde, hasta, construirPatron(cuenta),
                PageRequest.of(paginaSegura, tamanoSeguro));

        return PaginaEventosAuditoriaResponse.builder()
                .contenido(resultado.getContent().stream().map(this::mapToResponse).toList())
                .pagina(resultado.getNumber())
                .tamano(resultado.getSize())
                .totalElementos(resultado.getTotalElements())
                .totalPaginas(resultado.getTotalPages())
                .build();
    }

    // ------------------------------------------------------------------
    // Auxiliares
    // ------------------------------------------------------------------

    private String responsableActual() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return SISTEMA;
        }
        return recortar(auth.getName(), LONGITUD_CORREO);
    }

    /** Convierte el texto de búsqueda en un patrón LIKE seguro (sin comodines del usuario). */
    private String construirPatron(String cuenta) {
        if (cuenta == null) {
            return null;
        }
        String limpio = cuenta.trim().replaceAll("[%_\\\\]", "");
        if (limpio.isEmpty()) {
            return null;
        }
        return "%" + limpio.toLowerCase(Locale.ROOT) + "%";
    }

    private String recortar(String valor, int maximo) {
        if (valor == null) {
            return null;
        }
        String limpio = valor.trim();
        if (limpio.isEmpty()) {
            return null;
        }
        return limpio.length() > maximo ? limpio.substring(0, maximo) : limpio;
    }

    private EventoAuditoriaResponse mapToResponse(EventoAuditoria e) {
        return EventoAuditoriaResponse.builder()
                .id(e.getId())
                .categoria(e.getCategoria())
                .tipoEvento(e.getTipoEvento())
                .descripcionTipo(e.getTipoEvento().getDescripcion())
                .resultado(e.getResultado())
                .fechaEvento(e.getFechaEvento())
                .cuentaCorreo(e.getCuentaCorreo())
                .cuentaId(e.getCuentaId())
                .responsableCorreo(e.getResponsableCorreo())
                .detalle(e.getDetalle())
                .build();
    }
}
