-- HU26 - Consultar actividad de acceso y administración
-- Tabla de eventos de auditoría. Con spring.jpa.hibernate.ddl-auto=update Hibernate la crea sola;
-- este script sirve para crearla a mano o revisarla.
-- Restricción de seguridad: aquí NO se guardan contraseñas, tokens de sesión ni resultados médicos.

USE nutrisalud_db;

CREATE TABLE IF NOT EXISTS evento_auditoria (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    categoria          VARCHAR(20)  NOT NULL,           -- ACCESO | ADMINISTRACION
    tipo_evento        VARCHAR(40)  NOT NULL,           -- INICIO_SESION_EXITOSO, CUENTA_CREADA, ...
    resultado          VARCHAR(10)  NOT NULL,           -- EXITOSO | FALLIDO
    fecha_evento       DATETIME(6)  NOT NULL,
    cuenta_correo      VARCHAR(100) NULL,               -- cuenta relacionada con el evento
    cuenta_id          BIGINT       NULL,               -- solo si la cuenta existe
    responsable_correo VARCHAR(100) NULL,               -- quien hizo el cambio (vacío en accesos)
    detalle            VARCHAR(255) NULL,
    PRIMARY KEY (id),
    INDEX idx_evento_auditoria_fecha (fecha_evento),
    INDEX idx_evento_auditoria_cuenta (cuenta_correo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
