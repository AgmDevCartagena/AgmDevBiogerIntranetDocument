# GAN DYNAMIC — Documentación del Sistema

> **Sistema Integrado de Gestión de GAN DYNAMIC**
> Versión 1.0 — Marzo 2026

---

## Tabla de Contenidos

1. [Descripción General](#1-descripción-general)
2. [Funcionalidades del Sistema](#2-funcionalidades-del-sistema)
3. [Roles y Permisos](#3-roles-y-permisos)
4. [Arquitectura Técnica](#4-arquitectura-técnica)
5. [Stack Tecnológico](#5-stack-tecnológico)
6. [Modelo de Datos](#6-modelo-de-datos)
7. [API REST — Endpoints](#7-api-rest--endpoints)
8. [Autenticación y Seguridad](#8-autenticación-y-seguridad)
9. [Almacenamiento de Archivos](#9-almacenamiento-de-archivos)
10. [Manual de Despliegue](#10-manual-de-despliegue)
11. [Variables de Entorno](#11-variables-de-entorno)
12. [Desarrollo Local](#12-desarrollo-local)
13. [Estructura del Proyecto](#13-estructura-del-proyecto)

---

## 1. Descripción General

El Sistema Integrado de Gestión es una intranet web para GAN DYNAMIC que centraliza:

- El **mapa de procesos** organizacional interactivo.
- La **gestión documental** del Sistema de Gestión Integrado (SIG).
- El **acceso controlado** a procedimientos, formatos, instructivos, fichas, guías e indicadores por proceso.
- Un **panel de administración** para gestionar usuarios y documentos.

El sistema reemplaza un prototipo HTML/CSS estático por una plataforma con autenticación, roles de usuario, gestión dinámica de documentos y búsqueda integrada.

---

## 2. Funcionalidades del Sistema

### 2.1 Mapa de Procesos

Página principal del sistema que presenta el mapa de procesos organizacional de GAN DYNAMIC. Los procesos están organizados en categorías:

| Categoría visual en el mapa | Procesos                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Estratégicos                | Gestión Estratégica y Mejora Continua                                                                                       |
| Misionales                  | Gestión Comercial, Gestión de Operaciones                                                                         |
| Apoyo                       | Gestión Administrativa y Financiera, Gestión de Talento Humano, Gestión de Mantenimiento |

Elementos laterales del diagrama:

- Necesidades y expectativas del cliente
- Satisfacción del cliente

Nota: Gestión Integral, Objetivos del SIG y Políticas del SIG corresponden a accesos rápidos de navegación en la aplicación, no a una categoría visual del mapa de procesos.

Cada proceso es clickeable y lleva a su página de documentos.

### 2.2 Gestión Documental

- **Listado de documentos por proceso**: tabla con código, nombre, versión, fecha de publicación, nombre del archivo, tipo y tamaño.
- **Subida de documentos**: formulario con nombre y archivo adjunto.(`DOC-001`, `DOC-002`, ...).
- **Actualización de documentos**: permite cambiar nombre y/o archivo. Al reemplazar un archivo, el sistema guarda automáticamente la versión anterior en el historial.
- **Versionado automático**: cada actualización de archivo incrementa la versión (1.0 → 1.1 → 1.2...).
- **Historial de versiones**: registro completo de todos los cambios, incluyendo quién hizo el cambio y cuándo.
- **Eliminación lógica (soft delete)**: los documentos no se borran físicamente, se marcan como inactivos.

#### Tipos de archivo permitidos

| Tipo     | MIME Types                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------- |
| PDF      | `application/pdf`                                                                               |
| Word     | `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |
| Excel    | `application/vnd.ms-excel`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| Imágenes | `image/png`, `image/jpeg`, `image/svg+xml`, `image/webp`                                        |

**Tamaño máximo por archivo**: 100 MB.

### 2.3 Vista Previa de Documentos

Modal de vista previa integrado que soporta múltiples formatos:

- **PDF**: renderizado nativo en `<iframe>`.
- **Imágenes** (PNG, JPEG, WebP, SVG): renderizado nativo con `<img>`.
- **Word (DOCX)**: renderizado client-side con `docx-preview` (sin dependencias externas).
- **Otros formatos**: botón de descarga directa como fallback.

### 2.4 Búsqueda Global

Barra de búsqueda ubicada en el header del layout principal:

- Busca por **nombre de documento**, **código** o **nombre de proceso**.
- Funciona con un **delay de 2 segundos** para evitar peticiones excesivas.
- Muestra resultados en un popup debajo del campo de búsqueda.
- Al hacer click en un resultado, redirige a la ubicación exacta del documento (`/processes/:slug`).

### 2.5 Navegación Rápida

Barra de navegación con accesos directos a:

- Gestión Integral (`/processes/gestion-integral`)
- Mapa de Procesos (`/pages/process-map`)
- Objetivos del SIG (`/processes/objetivos-del-sig`)
- Políticas del SIG (`/processes/politicas-del-sig`)

### 2.6 Panel de Administración

Accesible desde `/admin` para usuarios autenticados:

- **Configuración de procesos** (`/admin/processes`): gestión documental por proceso (subir, actualizar y consultar historial de documentos) sin crear ni editar procesos.
- **Gestión de usuarios** (`/admin/users`): solo ADMIN. Crear, editar y gestionar usuarios del sistema.

### 2.7 Gestión de Usuarios

- Crear usuario con email, contraseña y rol.
- Editar usuario: cambiar email, rol y/o contraseña (dejar contraseña vacía para no cambiarla).
- Los usuarios eliminados se marcan como inactivos (soft delete).

---

## 3. Roles y Permisos

| Rol      | Descripción                                                          | Acceso                               |
| -------- | -------------------------------------------------------------------- | ------------------------------------ |
| `ADMIN`  | Gestión total: usuarios, procesos y documentos.                      | Todo el sistema                      |
| `EDITOR` | Puede subir, editar y eliminar documentos de los procesos asignados. | Panel de procesos y documentos       |
| `GUEST`  | Solo lectura. Navega el mapa de procesos y descarga documentos.      | Páginas públicas (sin autenticación) |

### Permisos por Endpoint

| Acción                          | GUEST | EDITOR | ADMIN |
| ------------------------------- | :---: | :----: | :---: |
| Ver mapa de procesos            |  ✅   |   ✅   |  ✅   |
| Listar procesos                 |  ✅   |   ✅   |  ✅   |
| Ver documentos de un proceso    |  ✅   |   ✅   |  ✅   |
| Descargar/previsualizar archivo |  ✅   |   ✅   |  ✅   |
| Buscar documentos               |  ✅   |   ✅   |  ✅   |
| Ver historial de versiones      |  ✅   |   ✅   |  ✅   |
| Subir documento                 |  ❌   |   ✅   |  ✅   |
| Editar documento                |  ❌   |   ✅   |  ✅   |
| Eliminar documento              |  ❌   |   ❌   |  ✅   |
| Gestionar usuarios              |  ❌   |   ❌   |  ✅   |

---

## 4. Arquitectura Técnica

```
┌──────────────────────────────────────────────────────┐
│                  Cliente (React SPA)                  │
│   Mapa de Procesos │ Documentos │ Búsqueda │ Admin   │
└─────────────────────────┬────────────────────────────┘
                          │ HTTP (cookies HttpOnly)
┌─────────────────────────▼────────────────────────────┐
│              Nginx (reverse proxy :8080)              │
│         /api/* → backend:3000 │ /* → SPA             │
└─────────────────────────┬────────────────────────────┘
                          │
┌─────────────────────────▼────────────────────────────┐
│                NestJS API (:3000)                     │
│   AuthModule │ UsersModule │ ProcessModule │          │
│   DocumentModule │ RedisModule                       │
└──┬──────────────┬──────────────┬──────────────┬──────┘
   │              │              │              │
 Redis        PostgreSQL      MinIO         Prisma
(tokens,     (datos)        (archivos)     (ORM)
blacklist)
```

### Servicios Docker

| Servicio   | Imagen              | Puerto Externo | Descripción                                |
| ---------- | ------------------- | -------------- | ------------------------------------------ |
| `postgres` | postgres:16         | 5432           | Base de datos principal                    |
| `redis`    | redis:7             | 6379           | Tokens de sesión y blacklist               |
| `minio`    | minio/minio:latest  | 9000 / 9001    | Almacenamiento de archivos (API / Consola) |
| `backend`  | Node 20 (custom)    | 3000           | API REST NestJS                            |
| `frontend` | nginx:1.27 (custom) | 8080           | SPA React + reverse proxy                  |

---

## 5. Stack Tecnológico

### Backend

| Componente     | Tecnología                          | Versión |
| -------------- | ----------------------------------- | ------- |
| Framework      | NestJS                              | v11     |
| Lenguaje       | TypeScript                          | v5.9    |
| ORM            | Prisma                              | v7      |
| Base de datos  | PostgreSQL                          | 16      |
| Caché/Sesiones | Redis (ioredis)                     | 7       |
| Almacenamiento | MinIO (minio npm)                   | 8       |
| Autenticación  | jsonwebtoken + cookies HttpOnly     | v9      |
| Hashing        | bcryptjs (cost 12)                  | v3      |
| Validación     | class-validator + class-transformer | v0.15   |
| Rate Limiting  | @nestjs/throttler                   | v6      |
| Seguridad HTTP | helmet                              | v8      |

### Frontend

| Componente     | Tecnología                    | Versión |
| -------------- | ----------------------------- | ------- |
| Framework      | React                         | 19      |
| Bundler        | Vite                          | 8       |
| Lenguaje       | TypeScript                    | v5.9    |
| Estilos        | Tailwind CSS                  | v4      |
| Componentes UI | shadcn/ui + Radix UI          | -       |
| Tablas         | TanStack React Table          | v8      |
| Routing        | React Router                  | v7      |
| Iconos         | Tabler Icons + Lucide         | -       |
| Vista DOCX     | docx-preview                  | v0.3    |
| Compilador     | React Compiler (babel plugin) | v1      |

---

## 6. Modelo de Datos

### Diagrama Entidad-Relación

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────┐
│     User     │       │  ProcessEditor   │       │   Process    │
├──────────────┤       ├──────────────────┤       ├──────────────┤
│ id (cuid PK) │◄──────│ userId (FK)      │──────►│ id (cuid PK) │
│ email (uniq) │       │ processId (FK)   │       │ slug (uniq)  │
│ name         │       │ @@unique(pId,uId)│       │ name         │
│ passwordHash │       └──────────────────┘       │ isActive     │
│ role (enum)  │                                  │ deletedAt    │
│ isActive     │                                  └──────┬───────┘
│ deletedAt    │                                         │
└──────┬───────┘                                         │
       │                         ┌───────────────────────┤
       │                         ▼                       ▼
       │                 ┌──────────────┐        ┌───────────────┐
       │                 │ ImageProcess │        │  ProcessItem  │
       │                 ├──────────────┤        ├───────────────┤
       │                 │ id (PK)      │        │ id (PK)       │
       │                 │ processId(FK)│        │ processId (FK)│
       │                 │ fileUrl      │        │ title / slug  │
       │                 └──────────────┘        └───────┬───────┘
       │                                                 │
       │                                                 ▼
       │                                         ┌───────────────┐
       │                                         │TypeItemProcess│
       │                                         ├───────────────┤
       │                                         │ id (PK)       │
       │                                         │ processItemId │
       │                                         │ name          │
       │                                         └───────────────┘
       │ uploadedBy 
       ▼ 
┌──────────────────┐                         ┌───────────────────────┐
│    Document      │                         │ FKs conectadas a:     │
├──────────────────┤                         │ - Process             │
│ id (cuid PK)     │◄────────────────────────┤ - ProcessItem         │
│ code (indexed)   │                         │ - TypeItemProcess     │
│ name             │                         └───────────────────────┘
│ version          │
│ fileUrl          │
│ isActive (bool)  │
│ processId (FK)   │
│ processItemId(FK)│
│ typeItemPro..(FK)│
│ uploadedById(FK) │
└──────┬───────────┘
       │
       │ history
       ▼
┌──────────────────┐
│ DocumentHistory  │
├──────────────────┤
│ id (cuid PK)     │
│ documentId (FK)  │
│ version          │
│ changedAt        │
│ changedById (FK) │
└──────────────────┘
```

### Enumeraciones

```
Role: ADMIN | EDITOR
```

### Convenciones

- **IDs**: cuid (string), generados automáticamente.
- **Tablas**: mapeadas a snake_case (`users`, `processes`, `process_items`, `type_item_process`, `process_editors`, `documents`, `image_process`, `document_history`).
- **Soft delete**: campo `deletedAt` (nullable). Cuando no es `null`, el registro se considera eliminado.
- **Timestamps**: `createdAt` y `updatedAt` automáticos en todos los modelos principales.

---

## 7. API REST — Endpoints

**Base URL**: `/api/v1`

### 7.1 Autenticación (`/auth`)

| Método | Ruta            | Acceso      | Descripción                                             |
| ------ | --------------- | ----------- | ------------------------------------------------------- |
| POST   | `/auth/login`   | Público     | Inicia sesión. Setea cookies HttpOnly con los tokens.   |
| POST   | `/auth/refresh` | Público     | Renueva el access token usando el refresh token cookie. |
| GET    | `/auth/me`      | Autenticado | Devuelve el perfil del usuario autenticado.             |
| POST   | `/auth/logout`  | Autenticado | Cierra sesión. Limpia cookies y blacklista el token.    |

**POST /auth/login**

- Body: `{ "email": "string", "password": "string" }` (min 8 caracteres)
- Respuesta: `{ "user": { "id", "name", "email", "role" } }`
- Cookies seteadas: `access_token` (15 min), `refresh_token` (7 días)
- Rate limit: 5 intentos por cada 15 minutos por IP.

**POST /auth/refresh**

- Body (opcional): `{ "refreshToken": "string" }` — si no se envía, se lee de la cookie.
- Respuesta: `{ "user": { "id", "name", "email", "role" } }`
- Rota el refresh token atómicamente en Redis.

### 7.2 Usuarios (`/users`)

Todos los endpoints requieren rol `ADMIN`.

| Método | Ruta         | Descripción                                               |
| ------ | ------------ | --------------------------------------------------------- |
| GET    | `/users`     | Listar todos los usuarios (excluye `passwordHash`).       |
| POST   | `/users`     | Crear usuario. Body: `{ email, password, role }`.         |
| PATCH  | `/users/:id` | Actualizar usuario. Body: `{ email?, password?, role? }`. |

### 7.3 Procesos (`/processes`)

| Método | Ruta               | Acceso  | Descripción                        |
| ------ | ------------------ | ------- | ---------------------------------- |
| GET    | `/processes`       | Público | Listar todos los procesos activos. |
| GET    | `/processes/:slug` | Público | Detalle de un proceso por su slug. |

#### Operaciones sobre documentos de un proceso

El `ProcessController` expone endpoints para subir y actualizar documentos asociados a un `Process` (no a `ProcessItem`). Estas rutas requieren rol `ADMIN` o `EDITOR` y aceptan `multipart/form-data` con un campo `file`.

| Método | Ruta                                 | Acceso        | Descripción                                         |
| ------ | ------------------------------------ | ------------- | --------------------------------------------------- |
| POST   | `/processes/:slug/documents`         | `ADMIN`, `EDITOR` | Subir un documento al proceso (campos: `file`, `name`). Tamaño máximo: 100 MB. Tipos permitidos: PDF e imágenes (`application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`). |
| PATCH  | `/processes/:slug/documents/:code`   | `ADMIN`, `EDITOR` | Actualizar nombre o archivo del documento (`file` opcional). Si se sube un nuevo archivo, la versión anterior se guarda en el historial. Límites y tipos iguales al POST. |

Notas:
- El `ProcessController` valida el tipo MIME y el tamaño del archivo antes de delegar la creación/actualización al servicio (`processService.createDocument` / `processService.updateDocument`).
- Estas rutas usan `FileInterceptor('file')` y el campo `name` se toma desde el body cuando aplica.
- Para listar/buscar documentos por `ProcessItem.slug` utiliza el controlador de documentos (`/docs/items/:slug/documents`).

### 7.4 Items

El `ItemsController` maneja las operaciones sobre `ProcessItem` y documentos asociados a un `ProcessItem`. Estas rutas permiten crear, listar, obtener, actualizar y eliminar items, así como subir/editar documentos relacionados.

| Método | Ruta                                            | Acceso            | Descripción                                                                 |
| ------ | ----------------------------------------------- | ----------------- | --------------------------------------------------------------------------- |
| POST   | `/items`                                        | `ADMIN`, `EDITOR` | Crear un `ProcessItem`. Body: `processId`, `title`, `slug`.                 |
| GET    | `/items/by-process/:processSlug`                | Público           | Listar `ProcessItem` para un `Process` dado (por `processSlug`).           |
| GET    | `/items/:slug`                                  | `ADMIN`, `EDITOR` | Obtener un `ProcessItem` por su `slug`.                                    |
| POST   | `/items/:id/documents`                          | `ADMIN`, `EDITOR` | Subir documento al item (multipart/form-data: `file`, body `CreateDocumentDto`). Límite: 100 MB. Tipos permitidos: PDF e imágenes. |
| PATCH  | `/items/:id/documents/:code`                    | `ADMIN`, `EDITOR` | Actualizar documento del item (body `UpdateDocumentDto`, `file` opcional). Si se sube archivo nuevo, se guarda la versión anterior en el historial. |
| PATCH  | `/items/:id`                                    | `ADMIN`, `EDITOR` | Actualizar `title` y/o `slug` del item.                                     |
| DELETE | `/items/:id`                                    | `ADMIN`, `EDITOR` | Eliminación lógica (soft delete) del item.                                  |

Notas:
- Los endpoints de subida/actualización usan `FileInterceptor('file')` y validan tamaño (100 MB) y MIME (`application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`) antes de delegar al servicio (`itemsService.createDocument` / `itemsService.updateDocument`).
- Al subir documentos vía `/items/:id/documents` se permiten campos opcionales en el body (`name`, `code`, `version`, `publishedAt`) según `CreateDocumentDto`.
- Para listar o buscar documentos por `ProcessItem.slug` también existe el endpoint en el módulo de documentos: `/docs/items/:slug/documents`.

### 7.5 Types

El `TypesController` (ruta base `/types`) gestiona tipos asociados a un `ProcessItem` y la subida/edición de documentos vinculados a esos tipos. Sus endpoints principales son:

| Método | Ruta                                 | Acceso            | Descripción                                                                 |
| ------ | ------------------------------------ | ----------------- | --------------------------------------------------------------------------- |
| POST   | `/types`                              | `ADMIN`, `EDITOR` | Crear un nuevo `Type` (body: `name`, `itemId`).                             |
| POST   | `/types/:id/documents`               | `ADMIN`, `EDITOR` | Subir documento al `Type` (multipart/form-data: `file`, body `CreateDocumentDto`). Límite: 100 MB. Tipos permitidos: PDF e imágenes. |
| PATCH  | `/types/:id/documents/:code`         | `ADMIN`, `EDITOR` | Actualizar documento del `Type` (body `UpdateDocumentDto`, `file` opcional). Si se sube archivo nuevo, se guarda la versión anterior en el historial. |
| PATCH  | `/types/:id`                         | `ADMIN`, `EDITOR` | Actualizar campos del `Type` (p. ej. `name`).                                |
| DELETE | `/types/:id`                         | `ADMIN`, `EDITOR` | Eliminación lógica (soft delete) del `Type`.                                 |

Notas:
- Los endpoints de subida/actualización usan `FileInterceptor('file')` y validan tamaño (100 MB) y MIME (`application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`) antes de delegar al servicio (`typeService.createDocument` / `typeService.updateDocument`).
- En la subida se aceptan campos opcionales según `CreateDocumentDto` (`name`, `code`, `version`, `publishedAt`).
- Los documentos asociados a `Type` se tratan igual que los de `Process`/`Item` respecto a versionado e historial.

### 7.6 Images

El `ImagesController` está montado en la ruta base `/images` y gestiona imágenes asociadas a `Process`.

| Método | Ruta                                 | Acceso            | Descripción                                                                 |
| ------ | ------------------------------------ | ----------------- | --------------------------------------------------------------------------- |
| GET    | `/images/processes/:slug`            | Público           | Listar las imágenes asociadas a un `Process` identificado por `slug`.       |
| GET    | `/images/:id/view`                   | Público           | Servir la imagen (stream). Devuelve `Content-Type` adecuado para la vista.  |
| POST   | `/images/processes/:slug`            | `ADMIN`, `EDITOR` | Subir una imagen para el `Process` (multipart/form-data: `file`). Tamaño máximo: 100 MB. |
| PATCH  | `/images/:id`                        | `ADMIN`, `EDITOR` | Reemplazar una imagen existente (campo `file` requerido).                   |
| DELETE | `/images/:id`                        | `ADMIN`           | Eliminación lógica (soft delete) de la imagen.                              |

Notas:
- El `ImagesController` requiere que el archivo esté presente en `POST`/`PATCH` y usa el servicio de almacenamiento para devolver streams en el endpoint de `view`.
- Para resolver el `Process` usa `process.slug` (modelo `Process`), no `ProcessItem`.
- El límite de tamaño es 100 MB (constante `MAX_FILE_SIZE`).
- El endpoint `GET /images/:id/view` sirve la imagen con `Content-Type: image/*` para permitir previsualización en el navegador.

### 7.7 Documentos

Nota: el controlador de documentos está montado en la ruta base `/docs` (p. ej. `/api/v1/docs`). Además, las rutas anidadas utilizan el `slug` de `ProcessItem` (no del `Process`), por lo que las consultas por proceso apuntan a `/docs/items/:slug/documents`.

#### Rutas públicas (lectura, descarga y historial)

| Método | Ruta (completa)                                           | Acceso  | Descripción                                 |
| ------ | --------------------------------------------------------- | ------: | ------------------------------------------- |
| GET    | `/api/v1/docs/items/:slug/documents`                      | Público | Listar documentos del `ProcessItem` dado.   |
| GET    | `/api/v1/docs/items/:slug/documents/:code`                | Público | Obtener documento por su `code` dentro del item. |
| GET    | `/api/v1/docs/documents/search?q={q}&processId={id}`      | Público | Buscar documentos (texto `q`, filtro `processId`). |
| GET    | `/api/v1/docs/documents/:id/download?disposition=inline`  | Público | Descargar o previsualizar archivo (`inline` por defecto). |
| GET    | `/api/v1/docs/documents/:id/history`                     | Público | Historial de versiones del documento.       |

#### Eliminación

| Método | Ruta                                 | Acceso | Descripción                         |
| ------ | ------------------------------------ | ------ | ----------------------------------- |
| DELETE | `/api/v1/docs/documents/:id`         | ADMIN  | Eliminación lógica (soft delete).   |

Notas:
- El controlador actual (`src/document/document.controller.ts`) expone operaciones de consulta, descarga, historial y eliminación.
- Los endpoints de subida/actualización de archivos no están expuestos en este controlador; la creación/edición de documentos se gestiona desde los endpoints administrativos o desde otro controlador del módulo (ver implementación del servicio y controladores relacionados si es necesario).
- `download` soporta el query param `disposition=attachment` para forzar descarga (`attachment`) o `inline` para vista previa.

---

## 8. Autenticación y Seguridad

### 8.1 Flujo de Autenticación

```
1. LOGIN (POST /auth/login)
   ├── Valida email + password (bcrypt compare, cost 12)
   ├── Genera accessToken (JWT, 15 min, contiene sub, role, jti)
   ├── Genera refreshToken (UUID v4, 7 días)
   ├── Almacena en Redis:
   │   ├── refresh_token:{userId} → token (TTL: 7 días)
   │   └── refresh_lookup:{token} → userId (TTL: 7 días)
   ├── Setea cookies HttpOnly: access_token, refresh_token
   └── Retorna datos del usuario

2. PETICIONES AUTENTICADAS
   ├── Cookie access_token enviada automáticamente
   ├── JwtAuthGuard verifica firma JWT
   ├── Verifica que el JTI no esté en blacklist de Redis
   └── Adjunta usuario a request.user

3. REFRESH (POST /auth/refresh)
   ├── Lee refresh_token de cookie (o body)
   ├── Busca userId en Redis vía refresh_lookup:{token}
   ├── Verifica que el token activo coincida
   ├── Rota atómicamente (pipeline Redis):
   │   ├── Nuevo refresh_token:{userId}
   │   ├── Elimina refresh_lookup:{oldToken}
   │   └── Crea refresh_lookup:{newToken}
   └── Setea nuevas cookies

4. LOGOUT (POST /auth/logout)
   ├── Elimina refresh token de Redis
   ├── Blacklista el JTI del access token (TTL: tiempo restante)
   └── Limpia cookies access_token y refresh_token
```

### 8.2 Guards (Sistema de Protección Global)

Todos los endpoints están protegidos por defecto vía `APP_GUARD`:

| Guard                  | Función                                                                     |
| ---------------------- | --------------------------------------------------------------------------- |
| `JwtAuthGuard`         | Verifica el token JWT (desde cookie o header). Consulta blacklist en Redis. |
| `RolesGuard`           | Verifica que el usuario tenga el rol requerido por `@Roles()`.              |
| `CustomThrottlerGuard` | Rate limiting global. Los usuarios ADMIN están exentos.                     |

**Decoradores disponibles:**

- `@Public()` — Marca un endpoint como público (sin autenticación).
- `@Roles('ADMIN')` o `@Roles('ADMIN', 'EDITOR')` — Restringe por rol.
- `@CurrentUser()` — Inyecta el usuario autenticado en el parámetro del método.

### 8.3 Estructura de Tokens en Redis

```
# Refresh token activo por usuario
Key:   refresh_token:{userId}
Value: {refreshTokenUUID}
TTL:   7 días (604800 segundos)

# Lookup inverso para encontrar userId desde el token
Key:   refresh_lookup:{token}
Value: {userId}
TTL:   7 días (604800 segundos)

# Blacklist de access tokens (post-logout)
Key:   blacklist:{jti}
Value: "1"
TTL:   Tiempo restante del access token
```

### 8.4 Cookies de Seguridad

| Cookie          | HttpOnly | SameSite | Secure (prod) | TTL    |
| --------------- | :------: | :------: | :-----------: | ------ |
| `access_token`  |    ✅    |   Lax    |      ✅       | 15 min |
| `refresh_token` |    ✅    |   Lax    |      ✅       | 7 días |

- **HttpOnly**: JavaScript no puede acceder a los tokens (protección contra XSS).
- **SameSite Lax**: protección contra CSRF para requests cross-origin no seguros.
- **Secure**: en producción, las cookies solo se envían por HTTPS.

### 8.5 Medidas de Seguridad Adicionales

| Medida                       | Implementación                                           |
| ---------------------------- | -------------------------------------------------------- |
| Hashing de contraseñas       | bcryptjs con cost factor 12                              |
| Rate limiting en login       | 5 intentos por IP cada 15 minutos                        |
| Rate limiting global         | 1500 peticiones por 10 minutos (exento para ADMIN)       |
| Headers HTTP seguros         | Helmet (HSTS, X-Content-Type-Options, etc.)              |
| CORS                         | Whitelist de orígenes via `FRONTEND_URL`                 |
| Validación de inputs         | class-validator en todos los DTOs, whitelist + transform |
| Soft delete                  | Datos nunca se eliminan físicamente                      |
| Validación de archivos       | MIME type whitelist + tamaño máximo 100 MB               |
| Cross-origin resource policy | `cross-origin` (necesario para preview de documentos)    |

---

## 9. Almacenamiento de Archivos

El sistema soporta dos backends de almacenamiento, controlados por la variable `FILE_STORAGE_TYPE`:

### 9.1 MinIO (Recomendado — `bucket`)

Almacenamiento S3-compatible para producción.

- **Bucket**: configurable vía `MINIO_BUCKET_NAME` (default: `gandynamic-docs`).
- **Auto-creación**: el bucket se crea automáticamente al iniciar el backend si no existe.
- **Consola web**: disponible en el puerto 9001 para administración visual.

### 9.2 Local (`local`)

Almacenamiento en sistema de archivos local (desarrollo).

- **Directorio base**: configurable vía `FILE_STORAGE_BASE_PATH` (default: `./uploads`).
- Se crea automáticamente si no existe.

### 9.3 Estructura de Archivos

Los archivos se almacenan con la siguiente estructura de ruta:

```
{nombre-proceso}/{nombre-documento}/v{version}-{timestamp}-{uuid}.{extension}
```

Ejemplo:

```
gestion-comercial/manual-de-procedimientos/v1.0-1710842400000-a1b2c3d4.pdf
```

- Los nombres de carpetas se normalizan: sin acentos, minúsculas, separados por guiones.
- Cada archivo tiene un UUID único para evitar colisiones.

---

## 10. Manual de Despliegue

### 10.1 Alcance del despliegue

Este despliegue levanta una intranet con:

- Mapa de procesos y consulta de documentos por proceso.
- Panel administrativo para configuración documental por proceso.
- Gestión de usuarios (solo rol ADMIN).
- Dos roles operativos: ADMIN y EDITOR.

Importante de negocio:

- Los procesos del sistema son fijos (seed inicial), no se crean ni editan desde la UI.
- La configuración de procesos se refiere a documentos (crear, actualizar, historiales).

### 10.2 Requisitos previos

- Docker 20+ y Docker Compose v2.
- Recursos mínimos recomendados: 2 vCPU, 4 GB RAM, 10 GB libres.
- Puertos disponibles: 8080 (frontend), 3000 (backend), 5432 (PostgreSQL), 6379 (Redis), 9000/9001 (MinIO).

### 10.3 Estructura esperada

Desde la raíz del proyecto:

- `docker-compose.yml` (orquestación completa)
- `siger-backend/.env.docker.gandynamic` (variables del backend)
- `SIGER-frontend/` y `siger-backend/` con sus Dockerfile

### 10.4 Configuración de almacenamiento (obligatorio elegir)

El sistema soporta dos modos vía `FILE_STORAGE_TYPE`:

1. `bucket` (MinIO/S3 compatible)
2. `local` (filesystem local o NAS montada)

#### Opción A: MinIO (`FILE_STORAGE_TYPE=bucket`)

Usar cuando se desea almacenamiento tipo bucket.

Variables clave en `siger-backend/.env.docker.gandynamic`:

```env
FILE_STORAGE_TYPE="bucket"
MINIO_ENDPOINT="minio"
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY="minioadmin"
MINIO_SECRET_KEY="minioadmin"
MINIO_BUCKET_NAME="gandynamic-docs"
```

#### Opción B: Local/NAS (`FILE_STORAGE_TYPE=local`)

Usar cuando los archivos deben ir a un sistema físico (incluyendo NAS).

Variables clave:

```env
FILE_STORAGE_TYPE="local"
FILE_STORAGE_BASE_PATH="/mnt/storage"
```

Para NAS en Docker, montar la ruta en el contenedor backend y usar la misma ruta interna:

```yaml
backend:
  volumes:
    - /mnt/nas/gandynamic-docs:/mnt/storage
```

Notas:

- En Linux host: usar rutas tipo `/mnt/nas/...`.
- En Windows host: compartir carpeta y mapear por ruta de Docker Desktop.
- En modo `local`, la app crea subcarpetas automáticamente por proceso/documento.

### 10.5 Variables de seguridad mínimas antes de producción

Actualizar como mínimo:

```env
JWT_SECRET="<secreto-largo-y-aleatorio>"
DATABASE_URL="postgresql://usuario:password_segura@postgres:5432/gandynamic_db"
FRONTEND_URL="https://tu-dominio"
```

Generación sugerida de secreto JWT:

```bash
openssl rand -base64 32
```

### 10.6 Levantar todo el proyecto (un solo comando)

Desde la raíz:

```bash
docker compose up -d --build
```

Esto levanta:

- `postgres`
- `redis`
- `minio`
- `backend`
- `frontend`

### 10.7 Verificación post-despliegue

Comprobar estado:

```bash
docker compose ps
```

Comprobar logs del backend:

```bash
docker compose logs backend --tail 100
```

Comprobar endpoints:

- Frontend: `http://localhost:8080`
- API: `http://localhost:3000/api/v1`
- MinIO Console (si bucket): `http://localhost:9001`

### 10.8 Inicialización de datos

Primera ejecución:

```bash
docker compose exec backend npx tsx prisma/seed.ts
```

> El seed requiere `ADMIN_PASSWORD` (y opcionalmente `ADMIN_EMAIL`) para crear el administrador. Se detiene si la base de datos contiene procesos de BIOGER.

Resultado esperado:

- Procesos base precargados.
- Usuario administrador inicial.

### 10.9 Operación diaria

Detener servicios:

```bash
docker compose down
```

Detener y borrar volúmenes:

```bash
docker compose down -v
```

Actualizar versión de la app:

```bash
git pull
docker compose up -d --build
```

### 10.10 Backups recomendados

- PostgreSQL: volumen `gandynamic_postgres_data`.
- MinIO: volumen `gandynamic_minio_data` (si `bucket`).
- NAS/local: respaldar la ruta de `FILE_STORAGE_BASE_PATH` (si `local`).

### 10.11 Troubleshooting rápido

1. Backend no inicia:

- Revisar `DATABASE_URL` y estado de `postgres`.
- Ver logs con `docker compose logs backend --tail 200`.

2. No cargan documentos/preview:

- Verificar modo de storage (`FILE_STORAGE_TYPE`).
- En `local`, validar mount y permisos en `FILE_STORAGE_BASE_PATH`.
- En `bucket`, validar credenciales y bucket de MinIO.

3. Error CORS/login:

- Validar `FRONTEND_URL` en backend.

4. Cambios no se ven en frontend:

- Rebuild: `docker compose up -d --build`.

---

## 11. Variables de Entorno

### 11.1 Backend (`siger-backend/.env.docker.gandynamic`)

#### Base de Datos

| Variable       | Requerida | Default | Descripción                                                                |
| -------------- | :-------: | ------- | -------------------------------------------------------------------------- |
| `DATABASE_URL` |    ✅     | -       | URL de conexión PostgreSQL. Formato: `postgresql://user:pass@host:port/db` |

#### Autenticación JWT

| Variable                 | Requerida | Default           | Descripción                                      |
| ------------------------ | :-------: | ----------------- | ------------------------------------------------ |
| `JWT_SECRET`             |    ✅     | -                 | Secreto para firmar tokens JWT. Mínimo 256 bits. |
| `JWT_ACCESS_EXPIRES_IN`  |    ❌     | `900` (15 min)    | TTL del access token en segundos.                |
| `JWT_REFRESH_EXPIRES_IN` |    ❌     | `604800` (7 días) | TTL del refresh token en segundos.               |

#### Redis

| Variable         | Requerida | Default     | Descripción              |
| ---------------- | :-------: | ----------- | ------------------------ |
| `REDIS_HOST`     |    ❌     | `localhost` | Host del servidor Redis. |
| `REDIS_PORT`     |    ❌     | `6379`      | Puerto de Redis.         |
| `REDIS_PASSWORD` |    ❌     | (vacío)     | Contraseña de Redis.     |

#### Almacenamiento de Archivos

| Variable                 | Requerida | Default        | Descripción                                                             |
| ------------------------ | :-------: | -------------- | ----------------------------------------------------------------------- |
| `FILE_STORAGE_TYPE`      |    ❌     | `bucket`       | Tipo de almacenamiento: `bucket` (MinIO/S3) o `local` (filesystem/NAS). |
| `FILE_STORAGE_BASE_PATH` |    ❌     | `/mnt/storage` | Ruta base para almacenamiento físico cuando `FILE_STORAGE_TYPE=local`.  |

#### MinIO (solo si `FILE_STORAGE_TYPE=bucket`)

| Variable            | Requerida | Default      | Descripción                |
| ------------------- | :-------: | ------------ | -------------------------- |
| `MINIO_ENDPOINT`    |    ❌     | `localhost`  | Host del servidor MinIO.   |
| `MINIO_PORT`        |    ❌     | `9000`       | Puerto de la API de MinIO. |
| `MINIO_USE_SSL`     |    ❌     | `false`      | Usar HTTPS para MinIO.     |
| `MINIO_ACCESS_KEY`  |    ❌     | `minioadmin` | Access key de MinIO.       |
| `MINIO_SECRET_KEY`  |    ❌     | `minioadmin` | Secret key de MinIO.       |
| `MINIO_BUCKET_NAME` |    ❌     | `gandynamic-docs` | Nombre del bucket.         |

#### Aplicación

| Variable       | Requerida | Default                 | Descripción                                  |
| -------------- | :-------: | ----------------------- | -------------------------------------------- |
| `PORT`         |    ❌     | `3000`                  | Puerto del servidor backend.                 |
| `FRONTEND_URL` |    ❌     | `http://localhost:8080` | URL del frontend (para CORS).                |
| `NODE_ENV`     |    ❌     | `development`           | Entorno. `production` activa cookies secure. |

### 11.2 Frontend (`SIGER-frontend/.env`)

| Variable       | Requerida | Default                        | Descripción                                                                                            |
| -------------- | :-------: | ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `VITE_API_URL` |    ✅     | `http://localhost:3000/api/v1` | URL base consumida por el frontend. En despliegues detrás de proxy ajustar al dominio correspondiente. |

> **Nota**: Las variables de entorno del frontend se inyectan en **tiempo de build** (Vite las reemplaza estáticamente). Para cambiarlas hay que reconstruir la imagen.

### 11.3 Ejemplo Completo para Producción

```env
# === Backend (.env.docker) ===

DATABASE_URL="postgresql://siger_prod:S3cur3P@ssw0rd!@postgres:5432/gandynamic_db"

FILE_STORAGE_TYPE="bucket"

REDIS_HOST="redis"
REDIS_PORT=6379

MINIO_ENDPOINT="minio"
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY="prod-access-key"
MINIO_SECRET_KEY="prod-secret-key-min-32-chars"
MINIO_BUCKET_NAME="gandynamic-docs"

JWT_SECRET="$(openssl rand -base64 32)"
JWT_ACCESS_EXPIRES_IN=900
JWT_REFRESH_EXPIRES_IN=604800

FRONTEND_URL="https://intranet.example.com"
PORT=3000
NODE_ENV=production
```

### 11.4 Ejemplo para almacenamiento en NAS (modo local)

```env
# === Backend (.env.docker) ===

DATABASE_URL="postgresql://siger_prod:password_segura@postgres:5432/gandynamic_db"

FILE_STORAGE_TYPE="local"
FILE_STORAGE_BASE_PATH="/mnt/storage"

REDIS_HOST="redis"
REDIS_PORT=6379

JWT_SECRET="<secreto-largo-y-aleatorio>"
JWT_ACCESS_EXPIRES_IN=900
JWT_REFRESH_EXPIRES_IN=604800

FRONTEND_URL="https://intranet.example.com"
PORT=3000
NODE_ENV=production
```

Adicionalmente en `docker-compose.yml` del despliegue, montar la NAS:

```yaml
backend:
  volumes:
    - /mnt/nas/gandynamic-docs:/mnt/storage
```

---

## 12. Desarrollo Local

### 12.1 Sin Docker (desarrollo activo)

#### Requisitos

- Node.js 20+
- PostgreSQL 16 corriendo localmente
- Redis 7 corriendo localmente
- (Opcional) MinIO corriendo localmente

#### Backend

```bash
cd siger-backend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.docker .env
# Editar .env con configuración local (localhost para todos los servicios)

# Generar cliente Prisma
npx prisma generate

# Crear/actualizar tablas en la base de datos
npx prisma db push

# Ejecutar seeder
npx tsx prisma/seed.ts

# Iniciar servidor de desarrollo (con hot reload)
npm run start:dev
```

#### Frontend

```bash
cd SIGER-frontend

# Instalar dependencias
npm install

# El archivo .env ya apunta a localhost:3000
# Iniciar servidor de desarrollo
npm run dev
```

### 12.2 Con Docker (servicios de infraestructura)

Opción híbrida: correr PostgreSQL, Redis y MinIO en Docker, pero el backend y frontend localmente para hot-reload:

```bash
# Solo iniciar los servicios de infraestructura
docker compose up -d postgres redis minio
```

Luego iniciar backend y frontend localmente como se indica arriba.

### 12.3 Comandos Útiles

#### Backend (`cd siger-backend`)

| Tarea           | Comando                         |
| --------------- | ------------------------------- |
| Servidor dev    | `npm run start:dev`             |
| Build           | `npm run build`                 |
| Lint            | `npm run lint`                  |
| Format          | `npm run format`                |
| Tests           | `npm run test`                  |
| Test específico | `npx jest path/to/file.spec.ts` |
| Tests E2E       | `npm run test:e2e`              |
| Generar Prisma  | `npx prisma generate`           |
| Push schema     | `npx prisma db push`            |
| Crear migración | `npx prisma migrate dev`        |
| Navegador de BD | `npx prisma studio`             |
| Ejecutar seed   | `npx tsx prisma/seed.ts`        |

#### Frontend (`cd SIGER-frontend`)

| Tarea        | Comando          |
| ------------ | ---------------- |
| Servidor dev | `npm run dev`    |
| Build        | `npm run build`  |
| Lint         | `npm run lint`   |
| Format       | `npm run format` |

---

## 13. Estructura del Proyecto

```
SIGER-intranet/
├── docker-compose.yml              # Orquestación de todos los servicios
├── CLAUDE.md                       # Guía para Claude Code
├── DOCS.md                         # Esta documentación
├── PRD.md                          # Product Requirements Document
│
├── siger-backend/                  # API REST (NestJS)
│   ├── Dockerfile
│   ├── .env.docker                 # Variables de entorno para Docker
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma           # Esquema de base de datos
│   │   └── seed.ts                 # Datos iniciales
│   ├── generated/prisma/           # Cliente Prisma generado
│   └── src/
│       ├── main.ts                 # Bootstrap de la aplicación
│       ├── app.module.ts           # Módulo raíz
│       ├── prisma.service.ts       # Servicio singleton de BD
│       ├── auth/
│       │   ├── auth.module.ts
│       │   ├── auth.controller.ts  # Login, refresh, logout, me
│       │   ├── auth.service.ts     # Lógica de autenticación
│       │   ├── jwt/
│       │   │   └── jwt.service.ts  # Firma y verificación JWT
│       │   ├── guards/
│       │   │   ├── jwt-auth.guard.ts         # Verificación de token
│       │   │   ├── roles.guard.ts            # Verificación de roles
│       │   │   └── custom-throttler.guard.ts # Rate limiting (skip ADMIN)
│       │   ├── decorators/
│       │   │   ├── public.decorator.ts       # @Public()
│       │   │   ├── roles.decorator.ts        # @Roles(...)
│       │   │   └── current-user.decorator.ts # @CurrentUser()
│       │   └── dto/
│       │       ├── login.dto.ts
│       │       └── refresh.dto.ts
│       ├── users/
│       │   ├── users.module.ts
│       │   ├── users.controller.ts
│       │   ├── users.service.ts
│       │   └── dto/
│       │       ├── create-user.dto.ts
│       │       └── update-user.dto.ts
│       ├── process/
│       │   ├── process.module.ts
│       │   ├── process.controller.ts
│       │   └── process.service.ts
│       ├── document/
│       │   ├── document.module.ts
│       │   ├── document.controller.ts
│       │   ├── document.service.ts
│       │   ├── storage.service.ts   # Abstracción local/MinIO
│       │   ├── minio.service.ts     # Cliente MinIO
│       │   └── dto/
│       │       ├── create-document.dto.ts
│       │       └── update-document.dto.ts
│       └── redis/
│           ├── redis.module.ts
│           └── redis.service.ts     # Tokens, blacklist
│
└── SIGER-frontend/                  # SPA React
    ├── Dockerfile                   # Build multi-stage (Node → nginx)
    ├── nginx.conf                   # Reverse proxy + SPA fallback
    ├── .env                         # VITE_API_URL
    ├── .env.example
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    └── src/
        ├── main.tsx                 # Punto de entrada
        ├── routes.tsx               # Definición de rutas
        ├── layout.tsx               # Layout principal (navbar, header, search)
        ├── lib/
        │   └── api.ts               # Cliente API (fetch + cookies)
        ├── hooks/
        │   └── useAuth.ts           # Contexto de autenticación
        ├── auth/
        │   └── auth-page.tsx        # Página de login
        ├── components/
        │   ├── ui/                  # Componentes shadcn/ui
        │   ├── login-form.tsx
        │   ├── require-role.tsx     # Guards de ruta (RequireAuth, RequireRole)
        │   ├── document-preview.tsx # Modal de vista previa
        │   ├── global-search.tsx    # Búsqueda en header
        │   └── processes-navbar.tsx # Navegación rápida
        ├── admin/
        │   ├── admin-layout.tsx     # Layout sidebar del admin
        │   └── users/
        │       ├── users-page.tsx
        │       └── user-form-dialog.tsx
        ├── processes/               # Gestión de procesos (admin)
        └── documents/               # Página de documentos históricos
```

### Mapa de Rutas del Frontend

| Ruta                 | Componente     | Acceso  | Descripción                                 |
| -------------------- | -------------- | ------- | ------------------------------------------- |
| `/auth`              | AuthPage       | Público | Login (redirige a /admin si ya autenticado) |
| `/pages/process-map` | ProcessMapPage | Público | Mapa de procesos (landing por defecto)      |
| `/processes/:slug`   | ProcessPage    | Público | Documentos de un proceso                    |
| `/historical`        | DocumentsPage  | Público | Tabla de documentos con búsqueda            |
| `/admin/processes`   | ProcessesIndex | EDITOR+ | Gestión de procesos (panel admin)           |
| `/admin/users`       | UsersPage      | ADMIN   | Gestión de usuarios                         |

Rutas legacy redirigidas:

- `/pages/management` → `/processes/gestion-integral`
- `/pages/goals` → `/processes/objetivos-del-sig`
- `/pages/policies` → `/processes/politicas-del-sig`
