# Tintorería | Integración PostgreSQL 16

## 1. Alcance y decisiones

- Spring Boot 3.2.2 y Java 21, Angular, API REST, JWT y Dockerfiles existentes se conservan. El Dockerfile del backend entregado es idéntico al original.
- Se añade el driver PostgreSQL gestionado por el BOM de Spring Boot. H2 se mantiene como perfil opcional `h2`, no persistente. PostgreSQL es el perfil predeterminado y explícito en Compose.
- Se elimina el dialecto H2 de la configuración común, se conserva `ddl-auto=update` para esta fase y se desactiva el SQL en logs del perfil PostgreSQL. La consola H2 queda deshabilitada en ambos Compose.
- Los dos Compose usan el mismo proyecto `personalproject`, la misma red y el mismo volumen `personalproject_postgres_data` para alternar modos en esta máquina. No ejecutar ambos simultáneamente ni compartir este volumen con otro servidor PostgreSQL. Para ambientes realmente independientes se necesitan bases/volúmenes y credenciales separados.
- Se conservan los puertos existentes: desarrollo 4200:4200 y 8080:8080 en todas las interfaces; producción local 127.0.0.1:4200:8080 y 127.0.0.1:8080:8080. PostgreSQL no publica 5432. Si el acceso a desarrollo es solo local, restringir también sus puertos a 127.0.0.1; no exponer el servidor de desarrollo públicamente.
- El usuario inicial `tintoreria` se conserva por compatibilidad con la configuración aportada. `POSTGRES_USER` crea un superusuario en instalaciones nuevas de la imagen oficial. Antes de un despliegue productivo real, separar el rol administrador del rol de aplicación, limitar privilegios, usar migraciones Flyway y `ddl-auto=validate`, actualizar dependencias y gestionar secretos/backup.
- No se entregó el código Java, frontend, ni un volcado H2; no se han validado consultas nativas, generación de IDs, esquema, autenticación, migración de registros ni ejecución real. No se han cambiado CORS, JWT ni el proxy Angular/NGINX.

## 2. Antes de reemplazar archivos: preservar datos existentes

**No detener ni reconstruir el backend actual hasta respaldar H2 si hay datos que conservar.** H2 es en memoria y perderá los datos cuando termine el proceso Java. No se migran automáticamente a PostgreSQL.

Si la consola H2 actual está habilitada y disponible de forma local, conectar con los datos actuales (`jdbc:h2:mem:enterprisedb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE`, usuario `sa`, contraseña vacía según el archivo original). Como administrador de H2, ejecutar:

```sql
SCRIPT TO '/tmp/h2-before-postgres.sql';
```

Desde la raíz del proyecto, mientras el backend original sigue activo:

```bash
umask 077
mkdir -p backups
# Usar el Compose que esté ejecutándose actualmente.
docker compose -f compose.dev.yaml cp backend:/tmp/h2-before-postgres.sql backups/h2-before-postgres.sql
ls -lh backups/h2-before-postgres.sql
chmod 600 backups/h2-before-postgres.sql
```

Verificar el respaldo antes de detener Java. El SQL H2 no es directamente portable a PostgreSQL: se debe revisar y transformar o migrar por tablas, preservando IDs y relaciones. No ejecutar ese SQL sin revisión en PostgreSQL. Si ya había un PostgreSQL inicializado, respaldarlo también antes de modificar la configuración, con las credenciales originales.

## 3. Instalar los archivos

Desde `~/Documents/VisualStudioCode/personalProject`, respaldar los cinco archivos originales o conservarlos en Git. Extraer `configuracion-tintoreria-postgresql.tar.gz` en esa raíz después de verificar el listado (`tar -tzf ...`). El paquete contiene solo configuración y esta guía; no reemplaza el código fuente. `.env.example` es una plantilla, no sobrescribe `.env`.

```bash
cd ~/Documents/VisualStudioCode/personalProject
tar -xzvf /ruta/configuracion-tintoreria-postgresql.tar.gz
```

Añadir `.env`, `backups/` al `.gitignore` existente si aún no están. No incluir credenciales en Git ni en imágenes Docker.

## 4. Credenciales y volumen

Primero comprobar si ya existe el volumen:

```bash
docker volume inspect personalproject_postgres_data
```

Si existe y PostgreSQL ya fue inicializado, mantener la contraseña original de `tintoreria` en `.env`. Cambiar `POSTGRES_PASSWORD` en Compose no modifica la contraseña de una base inicializada. No borrar el volumen para resolver una discrepancia de credenciales.

Solo en una instalación nueva, si no existe `.env` y se ha confirmado que la base no está inicializada:

```bash
(umask 077; set -C; printf 'DB_PASSWORD=%s\n' "$(openssl rand -hex 24)" > .env)
```

Si `.env` ya existe, editarlo y añadir `DB_PASSWORD` sin perder sus otras variables. No dejar el valor vacío. Si hay una variable `DB_PASSWORD` exportada en el shell, Compose puede priorizarla sobre `.env`; comprobar la coherencia sin imprimir secretos. Restringir acceso al archivo:

```bash
chmod 600 .env
docker volume create personalproject_postgres_data
```

El comando `docker volume create` conserva el volumen existente del mismo nombre. Si anteriormente usaste otro nombre de proyecto Compose, verificar el nombre de su volumen y respaldarlo antes de continuar. El volumen externo se debe crear antes del primer `up`. `docker compose down -v` no elimina volúmenes externos en versiones actuales de Compose, pero evitarlo de todos modos. `docker volume rm` y algunas operaciones de limpieza sí pueden destruir datos.

## 5. Despliegue desarrollo

```bash
docker compose -f compose.dev.yaml config --quiet
docker compose -f compose.dev.yaml up -d database
docker compose -f compose.dev.yaml ps
docker compose -f compose.dev.yaml logs --tail=50 database
```

Una vez respaldado H2 y verificado que PostgreSQL arranca, reconstruir solo el backend (no es necesario compilar Angular para migrar la base):

```bash
docker compose -f compose.dev.yaml up -d --build backend
docker compose -f compose.dev.yaml logs --tail=100 backend
docker compose -f compose.dev.yaml up -d
docker compose -f compose.dev.yaml ps
```

El backend debe esperar a `database` healthy. El healthcheck comprueba disponibilidad TCP, no credenciales ni esquema. Verificar en los logs el perfil `postgres`, HikariPool y el arranque de Spring Boot. URL frontend: http://localhost:4200. Backend: http://localhost:8080. La consola H2 ya no está disponible en el perfil PostgreSQL.

## 6. Validar la base

```bash
docker compose -f compose.dev.yaml exec database psql -U tintoreria -d tintoreria
```

En psql:

```sql
SELECT current_database(), current_user, version();
\dt
SELECT schemaname, tablename FROM pg_tables WHERE schemaname = 'public';
\q
```

Probar login y altas/consultas desde Angular. Crear un registro de prueba, reiniciar el backend y verificar que se conserva:

```bash
docker compose -f compose.dev.yaml up -d --force-recreate --no-deps backend
```

Después, si es una ventana de pruebas y ya existe backup, probar recreación de los servicios con `docker compose -f compose.dev.yaml down` (sin `-v`) y `docker compose -f compose.dev.yaml up -d`. Verificar nuevamente el mismo registro. No ejecutar `down` sobre otro ambiente activo.

## 7. Alternar al Compose de producción local

No ejecutar ambos modos al mismo tiempo. El volumen de datos es el mismo por decisión de compatibilidad con el laboratorio:

```bash
docker compose -f compose.dev.yaml down
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

El frontend de producción utiliza NGINX; para `/api/` requiere su configuración de proxy inverso existente o pendiente. Esta entrega no cambia dicha configuración ni CORS. El modo producción local es una imagen de despliegue, no una certificación de seguridad ni una separación real de ambientes.

## 8. Backup PostgreSQL y prueba de restauración

Desde la raíz del proyecto (usar `docker compose` sin `-f` si está activo el modo producción local):

```bash
umask 077
mkdir -p backups
BACKUP="backups/tintoreria-$(date +%Y%m%d-%H%M%S).dump"
if docker compose -f compose.dev.yaml exec -T database pg_dump -U tintoreria -d tintoreria -Fc > "$BACKUP"; then
  docker compose -f compose.dev.yaml exec -T database pg_restore --list < "$BACKUP"
else
  echo 'Error: backup no valido' >&2
  rm -f "$BACKUP"
fi
```

Guardar también una copia fuera del host, cifrada y con acceso restringido. El dump contiene datos personales potencialmente sensibles; no subirlo a Git. Este dump respalda una base, no todo el clúster ni sus roles globales.

Restauración no destructiva en una base nueva de pruebas (el nombre debe no existir y el dump debe haberse verificado):

```bash
docker compose -f compose.dev.yaml exec database createdb -U tintoreria tintoreria_restore
docker compose -f compose.dev.yaml exec -T database pg_restore -U tintoreria -d tintoreria_restore --exit-on-error < "$BACKUP"
docker compose -f compose.dev.yaml exec database psql -U tintoreria -d tintoreria_restore -c '\dt'
```

Si falla `createdb`, detenerse; no restaurar sobre una base existente. No apuntar la aplicación a la base de restauración sin una decisión explícita.

## 9. Perfil H2 opcional

Desde el backend local, con JDK 21 y Maven instalados:

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=h2
```

Detener primero cualquier servicio que use 8080. Este perfil usa memoria y no sirve como respaldo. Para pruebas que requieren el contexto H2: `mvn test -Dspring.profiles.active=h2`. La consola se mantiene deshabilitada salvo activación local explícita.

## Referencias oficiales

- Docker Compose volumes: https://docs.docker.com/reference/compose-file/volumes/
- Docker Compose down: https://docs.docker.com/reference/cli/docker/compose/down/
- PostgreSQL official image: https://hub.docker.com/_/postgres
- Spring Boot 3.2: https://docs.spring.io/spring-boot/docs/3.2.x/reference/html/howto.html
