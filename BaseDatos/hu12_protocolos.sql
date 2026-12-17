
USE nutrisalud_db;

-- =====================================================
-- HU12: REGISTRO Y GESTION DE PROTOCOLOS DE EVALUACION
-- =====================================================

-- 1. PROTOCOLO GENERAL
CREATE TABLE protocolo_evaluacion (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(150) NOT NULL,
    descripcion VARCHAR(500),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_protocolo_nombre UNIQUE (nombre)
) ENGINE=InnoDB;


-- 2. VERSIONES DEL PROTOCOLO
CREATE TABLE protocolo_version (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    protocolo_id BIGINT NOT NULL,
    numero_version INT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'BORRADOR',
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_aprobacion DATETIME NULL,
    aprobador_id BIGINT NULL,

    CONSTRAINT fk_version_protocolo
        FOREIGN KEY (protocolo_id)
        REFERENCES protocolo_evaluacion(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_version_aprobador
        FOREIGN KEY (aprobador_id)
        REFERENCES usuario(id)
        ON DELETE RESTRICT,

    CONSTRAINT uk_protocolo_version
        UNIQUE (protocolo_id, numero_version),

    CONSTRAINT chk_estado_version
        CHECK (estado IN ('BORRADOR', 'APROBADO')),

    CONSTRAINT chk_datos_aprobacion
        CHECK (
            (estado = 'BORRADOR'
                AND aprobador_id IS NULL
                AND fecha_aprobacion IS NULL)
            OR
            (estado = 'APROBADO'
                AND aprobador_id IS NOT NULL
                AND fecha_aprobacion IS NOT NULL)
        )
) ENGINE=InnoDB;


-- 3. MEDICIONES REQUERIDAS POR VERSION
CREATE TABLE protocolo_medicion (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    protocolo_version_id BIGINT NOT NULL,
    codigo VARCHAR(50) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    unidad VARCHAR(30) NOT NULL,
    tipo_dato VARCHAR(30) NOT NULL DEFAULT 'DECIMAL',
    obligatoria BOOLEAN NOT NULL DEFAULT TRUE,
    orden INT NOT NULL DEFAULT 1,

    CONSTRAINT fk_medicion_version
        FOREIGN KEY (protocolo_version_id)
        REFERENCES protocolo_version(id)
        ON DELETE RESTRICT,

    CONSTRAINT uk_medicion_codigo
        UNIQUE (protocolo_version_id, codigo),

    CONSTRAINT uk_medicion_orden
        UNIQUE (protocolo_version_id, orden)
) ENGINE=InnoDB;


-- 4. FORMULAS DE CALCULO POR VERSION
CREATE TABLE protocolo_formula (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    protocolo_version_id BIGINT NOT NULL,
    codigo_indicador VARCHAR(50) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    expresion LONGTEXT NOT NULL,
    unidad_resultado VARCHAR(30) NOT NULL,
    orden INT NOT NULL DEFAULT 1,

    CONSTRAINT fk_formula_version
        FOREIGN KEY (protocolo_version_id)
        REFERENCES protocolo_version(id)
        ON DELETE RESTRICT,

    CONSTRAINT uk_formula_codigo
        UNIQUE (protocolo_version_id, codigo_indicador),

    CONSTRAINT uk_formula_orden
        UNIQUE (protocolo_version_id, orden)
) ENGINE=InnoDB;


-- 5. RELACIONAR EVALUACIONES CON LA VERSION UTILIZADA
ALTER TABLE evaluacion_salto
    ADD COLUMN protocolo_version_id BIGINT NULL;

ALTER TABLE evaluacion_salto
    ADD CONSTRAINT fk_salto_protocolo_version
        FOREIGN KEY (protocolo_version_id)
        REFERENCES protocolo_version(id)
        ON DELETE RESTRICT;

CREATE INDEX idx_salto_protocolo_version
    ON evaluacion_salto(protocolo_version_id);

