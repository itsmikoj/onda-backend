# onda-backend

Backend base de la app de música: Hono sobre Cloudflare Workers, TypeScript, Supabase (Auth + Postgres) y Cloudflare R2 para los archivos de audio.

## Arquitectura

Organizado por dominio de negocio, con las integraciones externas detrás de un puerto:

```
src/
  index.ts                       # App Hono, CORS, manejo de errores y montaje de routers
  core/                          # Env del Worker, middleware de auth, errores, validación
  external/
    auth/                        # AuthPort + cliente + adaptador Supabase Auth
    database/                    # DatabasePort + cliente + adaptador Supabase (service role)
    storage/                     # StoragePort + cliente + adaptador R2
  modules/
    auth/                        # /auth/* (signup, login, refresh, me)
    tracks/                      # /tracks/* (alta, subida, listado, streaming por rangos, borrado)
supabase/migrations/             # SQL de las tablas (ejecutar en Supabase)
tests/                           # Tests unitarios y de humo (vitest)
```

Los módulos solo importan `*_client.ts` de `external/`, nunca un adaptador concreto. Cambiar de proveedor implica añadir un adaptador y cambiar la resolución en el cliente, sin tocar `modules/`.

## Puesta en marcha

1. Instalar dependencias: `npm install`.
2. Crear el bucket de R2: `npx wrangler r2 bucket create onda-media` (o ajustar `bucket_name` en `wrangler.jsonc`).
3. Copiar `.env.example` a `.dev.vars` y completar `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` (opcional: `ALLOWED_ORIGIN`).
4. Ejecutar `supabase/migrations/0001_create_tracks.sql` en el SQL Editor de Supabase.
5. Desarrollo local: `npm run dev`.
6. Producción: configurar los secretos con `wrangler secret put <NOMBRE>` y desplegar con `npm run deploy`.

Comandos: `npm run typecheck`, `npm test`.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/auth/signup` | Registro con email y contraseña (`session` es `null` si se requiere confirmación de email) |
| `POST` | `/auth/login` | Login, devuelve `accessToken` y `refreshToken` |
| `POST` | `/auth/refresh` | Renueva la sesión con `refreshToken` |
| `GET` | `/auth/me` | Usuario autenticado (requiere `Authorization: Bearer <token>`) |
| `GET` | `/tracks?limit=50&offset=0` | Lista las pistas del usuario |
| `POST` | `/tracks` | Crea una pista en estado `pending` (`title`, `artist?`, `durationSec?`) |
| `PUT` | `/tracks/:id/content` | Sube el audio a R2 (body crudo, `Content-Type` de audio y `Content-Length` obligatorios; máx. 50 MB) |
| `GET` | `/tracks/:id` | Detalle de una pista |
| `GET` | `/tracks/:id/stream` | Reproducción desde R2 con soporte de `Range` (`206 Partial Content`) |
| `DELETE` | `/tracks/:id` | Borra el objeto de R2 y el registro |

Formatos permitidos: `audio/mpeg`, `audio/mp4`, `audio/ogg`, `audio/wav`, `audio/flac`, `audio/webm`.

El flujo de subida es en dos pasos para poder validar propiedad, tipo y tamaño antes de escribir en R2. Las pistas de otro usuario devuelven `404` para no revelar su existencia. El acceso a `/tracks` requiere un token válido de Supabase Auth, verificado en cada petición.
