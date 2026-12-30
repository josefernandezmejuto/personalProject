# Tintorería — Liveness, Readiness y HealthCheck

## Alcance

Actualización sobre los archivos actuales del proyecto. Se conservan Spring Boot 3.2.2, Java 21, PostgreSQL 16, perfiles postgres/h2, red personal-network, volumen externo personalproject_postgres_data, puertos, credenciales y configuración JWT/CORS existente. No se modifican modelos, servicios, controladores ni registros de PostgreSQL.

El paquete incluye únicamente los siete archivos modificados y este README. Los demás archivos originales permanecen en el proyecto.

## Diseño

| Servicio | Comprobación Docker | Intervalo | Fallos consecutivos | Periodo de gracia |
|---|---|---|---|---|
| database | pg_isready TCP en 127.0.0.1:5432 (ya existente) | 10 s | 5 | 20 s |
| backend | GET /actuator/health/readiness (Java + datasource) | 10 s | 3 | 60 s |
| frontend dev | HTTP local :4200 y readiness de backend (Node.js 22) | 10 s | 3 | 180 s |
| frontend prod | HTTP local :8080 y readiness de backend (curl) | 10 s | 3 | 30 s |

Compose espera database=healthy antes de iniciar backend; frontend espera database y backend=healthy. La definición de servicios se reordenó solo para facilitar la lectura. El orden real lo establece depends_on.

Actuator expone únicamente health por HTTP; GET de las tres rutas indicadas es público, sin detalles de componentes. El filtro JWT existente deja pasar solicitudes sin Authorization y no se modifica. Liveness no incluye dependencias externas; Readiness incluye readinessState y db. El HealthCheck único de Docker para Java es Readiness, no Liveness, para controlar arranque y detectar pérdida de servicio JDBC. Docker no tiene dos estados de salud independientes. La sonda Liveness queda disponible para consultar y reutilizar en Kubernetes.

Los Dockerfiles garantizan curl en el runtime si la imagen base no lo trae. Se mantienen las imágenes y los usuarios existentes. En desarrollo, frontend utiliza fetch de Node 22 y no necesita instalar curl.

## Instalación (desarrollo)

Desde la raíz del proyecto:

```bash
cd ~/Documents/VisualStudioCode/personalProject
# Guardar una copia de los archivos afectados (no incluye datos de PostgreSQL).
tar -czf configuracion-pre-healthcheck-$(date +%Y%m%d-%H%M%S).tar.gz \
  compose.yaml compose.dev.yaml backend/pom.xml backend/Dockerfile frontend/Dockerfile \
  backend/src/main/resources/application.properties \
  backend/src/main/java/com/tuempresa/proyecto/config/SecurityConfig.java
# Si el archivo está en Downloads, ajustar la ruta según corresponda.
tar -xzf ~/Downloads/configuracion-liveness-readiness-actualizada.tar.gz
# Verificar la configuración de ambos ambientes.
docker compose -f compose.dev.yaml config --quiet
docker compose config --quiet
# Compilar antes de parar los servicios para reducir la interrupción.
docker compose -f compose.dev.yaml build backend
# Aplicar la secuencia de arranque también a los servicios que ya estaban activos.
docker compose -f compose.dev.yaml stop frontend backend
docker compose -f compose.dev.yaml up -d --wait --wait-timeout 300
docker compose -f compose.dev.yaml ps
```

No se requiere detener PostgreSQL, borrar volúmenes ni generar nuevas credenciales. Si ya existe el volumen externo, se reutiliza. No ejecutar desarrollo y producción simultáneamente (mismos puertos, nombre de proyecto y volumen).

Para producción local, utilizar `docker compose` en lugar de `docker compose -f compose.dev.yaml`, y construir ambos servicios (`docker compose build backend frontend`). Se conserva la configuración NGINX existente; este cambio no introduce un proxy de producción nuevo.

## Validaciones

```bash
curl -i http://localhost:8080/actuator/health
curl -i http://localhost:8080/actuator/health/liveness
curl -i http://localhost:8080/actuator/health/readiness
curl -i http://localhost:4200/
docker compose -f compose.dev.yaml ps
docker inspect --format '{{json .State.Health}}' personalproject-backend-1
docker inspect --format '{{json .State.Health}}' personalproject-frontend-1
docker inspect --format '{{json .State.Health}}' personalproject-database-1
```

Las tres peticiones de Actuator deben devolver HTTP 200 y `{"status":"UP"}` cuando todo funciona. Los tres contenedores deben alcanzar `healthy`. Si hay un problema, consultar `docker compose -f compose.dev.yaml logs --tail=100 backend frontend database` y la salida de los inspect anteriores.

## Prueba controlada de indisponibilidad (laboratorio)

Esta prueba interrumpe temporalmente el acceso a los datos. No elimina los registros. No realizarla mientras se guardan facturas u otras operaciones.

```bash
docker compose -f compose.dev.yaml stop database
curl -i --max-time 40 http://localhost:8080/actuator/health/liveness
curl -i --max-time 40 http://localhost:8080/actuator/health/readiness
docker compose -f compose.dev.yaml ps
# Recuperar el servicio incluso si alguna consulta anterior falla.
docker compose -f compose.dev.yaml start database
docker compose -f compose.dev.yaml up -d --wait --wait-timeout 300
```

Esperado: Java sigue vivo (HTTP 200 UP), Readiness devuelve 503 DOWN si el indicador JDBC concluye; puede tardar debido al timeout de HikariCP. Los HealthChecks de backend y frontend pueden fallar por timeout y marcar ambos unhealthy tras los fallos consecutivos, sin que sus procesos se detengan. Tras recuperar PostgreSQL deberían recuperar healthy. Si el frontend o Java no responden, revisar los logs. No hay reinicio automático por unhealthy; las políticas restart existentes reaccionan a la terminación del proceso y no necesariamente respetan el orden de arranque en reinicios autónomos de Docker Engine. `depends_on` controla el arranque gestionado por Compose.

## Kubernetes / OpenShift (referencia para el futuro)

Fragmento para un contenedor backend en un Deployment; no es un manifiesto completo. La aplicación puede reutilizar sus endpoints de Actuator.

```yaml
startupProbe:
  httpGet:
    path: /actuator/health/liveness
    port: 8080
  periodSeconds: 5
  timeoutSeconds: 4
  failureThreshold: 24
livenessProbe:
  httpGet:
    path: /actuator/health/liveness
    port: 8080
  periodSeconds: 10
  timeoutSeconds: 4
  failureThreshold: 3
readinessProbe:
  httpGet:
    path: /actuator/health/readiness
    port: 8080
  periodSeconds: 10
  timeoutSeconds: 4
  failureThreshold: 3
```

## Validación realizada al preparar el paquete

Parseo de ambos YAML y del POM XML; comparación semántica con las configuraciones originales (PostgreSQL, puertos, red y volúmenes intactos, dependencias originales Maven conservadas). Prueba local del HealthCheck Node con dos servidores HTTP simulados: 200/200 correcto, 200/503 y 503/200 detectados como fallo. La compilación y el arranque real deben verificarse en el laboratorio: no se dispone de Docker ni del código fuente completo en el entorno de preparación. CORS se conserva sin cambios; la configuración recibida no incluye el origen público de Cloudflare, cuestión independiente de esta implementación.

Referencias: https://docs.docker.com/compose/how-tos/startup-order/ y https://docs.spring.io/spring-boot/docs/3.2.11/reference/html/actuator.html
