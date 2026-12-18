package pe.com.nutrisalud.api.model.enums;

/**
 * HU26 - Tipos de evento que se registran automáticamente.
 * Cada tipo pertenece a una categoría (acceso o administración) y tiene una
 * descripción legible para mostrarla en la pantalla de auditoría.
 */
public enum TipoEventoAuditoria {

    INICIO_SESION_EXITOSO(CategoriaEventoAuditoria.ACCESO, "Inicio de sesión exitoso"),
    INICIO_SESION_FALLIDO(CategoriaEventoAuditoria.ACCESO, "Intento de inicio de sesión fallido"),

    CUENTA_CREADA(CategoriaEventoAuditoria.ADMINISTRACION, "Cuenta creada"),
    CUENTA_ACTIVADA(CategoriaEventoAuditoria.ADMINISTRACION, "Cuenta activada"),
    CUENTA_DESACTIVADA(CategoriaEventoAuditoria.ADMINISTRACION, "Cuenta desactivada"),
    CONTRASENA_RESTABLECIDA(CategoriaEventoAuditoria.ADMINISTRACION, "Contraseña restablecida por el administrador"),
    EMPRESAS_ASIGNADAS(CategoriaEventoAuditoria.ADMINISTRACION, "Empresas asignadas a un médico"),
    EMPRESA_RETIRADA(CategoriaEventoAuditoria.ADMINISTRACION, "Empresa retirada de un médico");

    private final CategoriaEventoAuditoria categoria;
    private final String descripcion;

    TipoEventoAuditoria(CategoriaEventoAuditoria categoria, String descripcion) {
        this.categoria = categoria;
        this.descripcion = descripcion;
    }

    public CategoriaEventoAuditoria getCategoria() {
        return categoria;
    }

    public String getDescripcion() {
        return descripcion;
    }
}
