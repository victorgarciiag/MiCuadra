# MiCuadra

App para el jinete: el día a día de sus caballos (diario, salud, gastos y concursos), con cuentas de usuario.

**Stack:** Spring Boot 3 (Java 21) · Angular 19 · PostgreSQL 16 · Flyway · Docker · servidor casero + túnel de Cloudflare.

## Arrancar en local

```bash
docker compose up -d                                 # solo PostgreSQL (puerto 5432)
cd micuadra-backend && mvn spring-boot:run           # API en http://localhost:8080
cd micuadra-frontend && npm install && npx ng serve  # http://localhost:4200 (proxy /api -> :8080)
```

- En una BD vacía se crea la cuenta **demo / demo1234** con unos pocos datos de prueba (`DATOS_DEMO=false` para no crearla).
- Si tu BD local es de antes del login: `docker compose down -v && docker compose up -d` para empezar de cero, o arranca el backend con `PROPIETARIO_INICIAL=tu-usuario` y regístrate con ese usuario para quedarte con los caballos que ya había.
- Tests: `cd micuadra-backend && mvn verify` (necesita Docker abierto: levanta un Postgres con Testcontainers).

## Qué hay

- **Inicio:** agenda de la semana, cuidados pendientes (con botón *Hecho*), próximos concursos y gasto del mes.
- **Campana:** cuidados atrasados y de los próximos 30 días; *Hecho* lo apunta hoy y calcula la próxima fecha.
- **Caballo:** foto, diario, salud, gastos y ficha. Tocando una fila se edita (y desde ahí se borra).
- **Concursos:** próximos y pasados, con qué caballos van.
- **Gastos:** total del mes por categoría y por caballo.
- **Mi cuenta:** nombre y email, cambio de contraseña (cierra las otras sesiones) y baja con borrado de todos los datos.
- **Instalable en el móvil (PWA):** en Safari/Chrome, *Añadir a pantalla de inicio*.

## Seguridad

- Login con usuario + contraseña (también vale el email); el email se pide al registrarse. Contraseñas con BCrypt. Tras 5 fallos seguidos, ese usuario queda bloqueado 15 minutos.
- Sesión en cookie `SESSION` HttpOnly, SameSite=Lax y Secure en HTTPS, guardada en Postgres (Spring Session): dura 30 días y no se pierde al desplegar.
- CSRF con cookie `XSRF-TOKEN` + cabecera `X-XSRF-TOKEN` (Angular lo hace solo).
- Cada usuario solo ve y modifica lo suyo; lo de otro devuelve 404.
- Nginx: CSP estricta, HSTS, `nosniff`, `X-Frame-Options`, sin versión del servidor. Actuator solo expone `/actuator/health` y no se publica fuera.

## Base de datos

Esquema con Flyway (`micuadra-backend/src/main/resources/db/migration`); Hibernate solo valida (`ddl-auto=validate`).
Para cambiar el modelo: nueva migración `V3__lo_que_sea.sql`, nunca editar una ya aplicada.
Una BD creada antes de Flyway se toma como V1 y solo se aplica lo nuevo.

## Desplegar en preproducción (servidor HP)

La app corre en el HP con Docker; el túnel de Cloudflare (`cloudflared`, URL `trycloudflare.com`) solo la publica en internet.

Primera vez, en `~/server/micuadra`: `cp .env.example .env` y rellénalo (`DB_PASSWORD`, `PROPIETARIO_INICIAL`...).

```bash
ssh servidor            # o servidor-fuera (Tailscale)
cd ~/server/micuadra
git pull
docker compose up -d --build
docker compose logs cloudflared | grep trycloudflare   # URL pública (cambia si se reinicia el túnel)
```

## CI

`.github/workflows/ci.yml` pasa los tests del backend y compila el frontend en cada push y PR. Dependabot abre PRs semanales con actualizaciones.

## API

| Método | Ruta |
|---|---|
| POST | `/api/auth/registro` `{username, email, password, nombre}`, `/api/auth/login` `{usuario, password}`, `/api/auth/logout` |
| GET | `/api/auth/yo` |
| PUT/DELETE | `/api/cuenta` (datos / baja con `{password}`), PUT `/api/cuenta/password` `{actual, nueva}` |
| GET/POST/PUT/DELETE | `/api/caballos` |
| GET/POST | `/api/caballos/{id}/sesiones`, `/api/caballos/{id}/salud`, `/api/caballos/{id}/gastos` |
| PUT/DELETE | `/api/sesiones/{id}`, `/api/salud/{id}`, `/api/gastos/{id}` |
| GET | `/api/gastos?mes=2026-11`, `/api/avisos`, `/api/agenda?desde=&hasta=` |
| GET/POST/PUT/DELETE | `/api/concursos` (`?pasados=true` para los ya celebrados) |

## Pendiente

- Copias de seguridad de la BD y despliegue automático (para producción).
- Recuperar contraseña por email (necesita un servicio de envío).
- Dominio propio + túnel de Cloudflare con nombre.
- Subida de documentos (pasaporte, facturas) y audio en el diario.
