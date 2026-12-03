# NutriSalud API

Backend REST para el sistema de gestión de Exámenes Médicos Ocupacionales (EMO) de **NutriSalud**.

## Requisitos previos

- **Java 17** (JDK 17)
- **MySQL 8.x** en ejecución en `localhost:3306`
- **Maven** (o usar el wrapper incluido `./mvnw` / `mvnw.cmd`)
- Cuenta de **Mailtrap** (para pruebas de envío de correos con PDF)

## 1. Base de datos

Crea la base de datos vacía en MySQL (Hibernate generará/actualizará las tablas automáticamente al iniciar):

```sql
CREATE DATABASE nutrisalud_db;
```

## 2. Configuración local (`application-local.properties`)

> **Importante:** **NO modifiques `application.properties`**. Ese archivo ya tiene activado el perfil `local` (`spring.profiles.active=local`) y se comparte en el repositorio. Toda tu configuración personal va únicamente en `application-local.properties`.

1. Crea tu archivo local copiando la plantilla:
    - Copia `src/main/resources/application-local.properties.example`
    - Renombra la copia a `src/main/resources/application-local.properties`

2. Abre `src/main/resources/application-local.properties` y **modifica únicamente estos valores** con los tuyos:

   ```properties
   # 1. Tus credenciales de MySQL local
   spring.datasource.username=root
   spring.datasource.password=TU_PASSWORD_MYSQL

   # 2. Tu clave secreta JWT en Base64 (mínimo 32 bytes)
   app.jwt.secret=PEGA_AQUI_TU_CLAVE_BASE64

   # 3. Tus credenciales SMTP de Mailtrap (sandbox.smtp.mailtrap.io)
   spring.mail.username=TU_USUARIO_MAILTRAP
   spring.mail.password=TU_PASSWORD_MAILTRAP
   ```

3. Para generar `app.jwt.secret`, ejecuta uno de estos comandos en tu terminal y pega el resultado:

   ```bash
   # Con Node.js
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

   # O con Git Bash / OpenSSL
   openssl rand -base64 32
   ```

> **Nota:** `application-local.properties` está en `.gitignore`, así que tus cambios locales nunca se subirán a GitHub.

## 3. Ejecutar el proyecto

Desde la carpeta `nutrisalud-api/`:

```bash
# Windows (PowerShell / CMD)
.\mvnw.cmd spring-boot:run

# Git Bash / Linux / macOS
./mvnw spring-boot:run
```

La API quedará disponible en `http://localhost:8080/api`.

## 4. Acceso inicial

Al iniciar por primera vez, `DataInitializer` crea automáticamente el usuario administrador por defecto:
- **Correo:** `admin1@nutrisalud.com`
- **Rol:** `ADMIN`
- **Clave:** `admin123`

*(Solicita la contraseña inicial al equipo o revísala en `DataInitializer.java`.)*

## 5. Ejecutar pruebas "Opcional"

```bash 
./mvnw test
```