# Integración del catálogo de servicios adicionales

Paquete para `personalProject`. Contiene diez archivos nuevos de aplicación, dos SQL opcionales y esta guía. No reemplaza archivos de artículos, facturas, seguridad o configuración.

## 1. Configuración de esquema

Desde la raíz del proyecto:

```bash
grep -RniE 'ddl-auto|flyway|liquibase|sql.init' backend/src/main/resources/ backend/pom.xml
docker compose -f compose.dev.yaml exec -T backend printenv SPRING_JPA_HIBERNATE_DDL_AUTO
```

Si el perfil postgres utiliza `ddl-auto=update`, Hibernate debería crear la tabla nueva al arrancar. Si se utiliza Flyway o Liquibase, incorporar la definición de la tabla como una migración siguiendo el mecanismo existente. Si el esquema se administra manualmente (`validate` o `none`), ejecutar el SQL 01 antes de reconstruir. No utilizar `create` ni `create-drop` en una base con datos existentes.

```bash
docker compose -f compose.dev.yaml exec -T database psql -v ON_ERROR_STOP=1 -U tintoreria -d tintoreria < scripts/servicios-adicionales/01-crear-tabla.sql
```

## 2. Navegación Angular

En `frontend/src/app/app.routes.ts`, agregar dentro de la misma lista de rutas y con la misma protección que Artículos, antes de cualquier ruta comodín:

```typescript
{
  path: 'servicios-adicionales',
  loadComponent: () => import('./components/servicio-adicional/servicio-adicional')
    .then(m => m.ServicioAdicionalComponent)
}
```

Conservar el guard de autenticación de Artículos (si está en la ruta individual, copiarlo; si está en la ruta padre, agregar como ruta hermana). Ajustar la ruta relativa al menú si las páginas están anidadas. En el menú, duplicar la entrada de Artículos, conservar sus clases, y cambiar su destino a `servicios-adicionales`, su etiqueta a `Servicios Adicionales` y, opcionalmente, su icono a `bi bi-scissors`. No se incluye un reemplazo del menú ni de app.routes.ts porque no fueron proporcionados.

## 3. Desplegar en local

```bash
docker compose -f compose.dev.yaml up -d --build --no-deps --wait backend
docker compose -f compose.dev.yaml ps
docker compose -f compose.dev.yaml exec -T database psql -U tintoreria -d tintoreria -c '\d servicios_adicionales'
```

Angular usa el código montado en el volumen; verificar que compile y recargar el navegador. No se necesita reiniciar PostgreSQL o Cloudflare. El nuevo endpoint utiliza el interceptor JWT y el proxy `/api/**` existentes.

## 4. Datos de ejemplo (opcional)

Una vez creada la tabla, y únicamente si se desean los precios de desarrollo de ejemplo:

```bash
docker compose -f compose.dev.yaml exec -T database psql -v ON_ERROR_STOP=1 -U tintoreria -d tintoreria < scripts/servicios-adicionales/02-catalogo-ejemplo.sql
```

El script no modifica los registros existentes con los mismos códigos. Los precios no son precios comerciales validados.

## 5. Prueba funcional

- Acceder desde `http://localhost:4200/servicios-adicionales` si la ruta es de primer nivel, después de iniciar sesión.
- Crear un servicio con código único y precios positivos de hasta dos decimales, editarlo y buscarlo por código y descripción.
- Borrar un servicio: debe aparecer inactivo, no desaparecer de la base de datos. Se puede reactivar mediante Editar.
- Comprobar que un código duplicado se rechaza (409 en API).
- Verificar que las facturas y los artículos existentes no han sido alterados.

API: GET y POST `/api/servicios-adicionales`, GET/PUT/DELETE `/api/servicios-adicionales/{id}`, GET `/api/servicios-adicionales?soloActivos=true`.

Verificación realizada fuera del proyecto: análisis sintáctico Java (5 archivos), transpilación TypeScript (3 archivos) y prueba aislada de búsqueda y ordenamiento. Falta compilación Maven, compilación de plantillas Angular y prueba real contra PostgreSQL. No se ha conectado a la base del usuario ni ejecutado los SQL.
