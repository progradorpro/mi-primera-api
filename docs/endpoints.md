# Endpoints de primeraApi

Documento de referencia rápida. La documentación interactiva está en:

- **Swagger UI:** https://primera-api-q77n.onrender.com/docs
- **Especificación OpenAPI:** https://primera-api-q77n.onrender.com/openapi.json

| Dato | Valor |
| --- | --- |
| URL base (producción) | `https://primera-api-q77n.onrender.com` |
| URL base (local) | `http://localhost:3000` |
| Formato | JSON (`Content-Type: application/json`) |
| Autenticación | JWT en `Authorization: Bearer <token>` |
| Duración del token | 1 hora |

---

## Resumen

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| `GET` | `/` | No | Mensaje de funcionamiento |
| `GET` | `/health` | No | Estado del proceso y de MongoDB |
| `POST` | `/api/users` | No | Registrar usuario |
| `POST` | `/api/users/login` | No | Login y obtención de JWT |
| `GET` | `/api/users` | **Sí** | Listar usuarios |
| `GET` | `/api/users/:id` | **Sí** | Obtener un usuario por id |
| `PUT` | `/api/users/:id` | **Sí** | Actualizar usuario (reemplaza datos) |
| `PATCH` | `/api/users/:id` | **Sí** | Actualizar parcialmente un usuario |
| `DELETE` | `/api/users/:id` | **Sí** | Eliminar usuario |
| `GET` | `/docs` | No | Swagger UI |
| `GET` | `/openapi.json` | No | Especificación OpenAPI |

---

## 1. GET /

Comprueba que la API responde.

**Respuesta `200`**

```json
{ "mensaje": "API funcionando correctamente" }
```

```bash
curl https://primera-api-q77n.onrender.com/
```

---

## 2. GET /health

Usado por Render y por monitoreo. Devuelve `200` solo si la base está conectada.

**Respuesta `200`**

```json
{
  "estado": "ok",
  "baseDatos": "primeraApi",
  "uptimeSegundos": 45
}
```

**Respuesta `503`** — el proceso vive pero perdió MongoDB:

```json
{
  "estado": "degradado",
  "baseDatos": null,
  "uptimeSegundos": 12
}
```

```bash
curl https://primera-api-q77n.onrender.com/health
```

---

## 3. POST /api/users

Registra un usuario. La contraseña se guarda con hash bcrypt. El email es único.

**Cuerpo**

| Campo | Tipo | Obligatorio | Notas |
| --- | --- | --- | --- |
| `name` | string | Sí | Nombre del usuario |
| `email` | string | Sí | Único en la base |
| `password` | string | Sí | Se encripta antes de guardar |

```json
{
  "name": "Usuario Demo",
  "email": "demo@example.com",
  "password": "ClaveSegura123"
}
```

**Respuesta `201`**

```json
{ "message": "Usuario registrado correctamente" }
```

| Código | Cuándo |
| --- | --- |
| `201` | Usuario creado |
| `400` | El correo ya está registrado |
| `500` | Datos inválidos o error de base |

```bash
curl -X POST https://primera-api-q77n.onrender.com/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Usuario Demo","email":"demo@example.com","password":"ClaveSegura123"}'
```

---

## 4. POST /api/users/login

Verifica credenciales y devuelve un JWT válido por 1 hora.

**Cuerpo**

```json
{
  "email": "demo@example.com",
  "password": "ClaveSegura123"
}
```

**Respuesta `200`**

```json
{
  "message": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6..."
}
```

| Código | Cuándo |
| --- | --- |
| `200` | Credenciales correctas |
| `401` | Contraseña incorrecta |
| `404` | Usuario no encontrado |
| `500` | Error interno |

```bash
curl -X POST https://primera-api-q77n.onrender.com/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"ClaveSegura123"}'
```

---

## 5. GET /api/users

Lista todos los usuarios. **Requiere token.**

**Cabecera**

```
Authorization: Bearer <token>
```

**Respuesta `200`**

```json
[
  {
    "_id": "66f1a2b3c4d5e6f708192a3b",
    "name": "Usuario Demo",
    "email": "demo@example.com",
    "createdAt": "2026-12-06T23:59:12.555Z",
    "updatedAt": "2026-12-06T23:59:12.555Z"
  }
]
```

| Código | Cuándo |
| --- | --- |
| `200` | Lista devuelta |
| `401` | Sin token, token inválido o expirado |
| `500` | Error de base |

> El hash de la contraseña **no** se devuelve en ninguna respuesta.

```bash
curl https://primera-api-q77n.onrender.com/api/users \
  -H "Authorization: Bearer <token>"
```

---

## 6. GET /api/users/:id

Obtiene un único usuario por su id. **Requiere token.**

**Respuesta `200`**

```json
{
  "_id": "66f1a2b3c4d5e6f708192a3b",
  "name": "Usuario Demo",
  "email": "demo@example.com",
  "createdAt": "2026-12-06T23:59:12.555Z",
  "updatedAt": "2026-12-06T23:59:12.555Z"
}
```

| Código | Cuándo |
| --- | --- |
| `200` | Usuario encontrado |
| `400` | El id no es un ObjectId válido (ej. `no-es-un-id`) |
| `401` | Sin token o token inválido |
| `404` | Usuario no encontrado |

```bash
curl https://primera-api-q77n.onrender.com/api/users/<id> \
  -H "Authorization: Bearer <token>"
```

---

## 7. PUT /api/users/:id

Actualiza `name` y/o `email` de un usuario. **Requiere token.**

**Cuerpo** (ambos campos opcionales; solo se aplican los enviados)

```json
{
  "name": "Usuario Actualizado",
  "email": "nuevo@example.com"
}
```

**Respuesta `200`** — el usuario ya actualizado:

```json
{
  "_id": "66f1a2b3c4d5e6f708192a3b",
  "name": "Usuario Actualizado",
  "email": "nuevo@example.com"
}
```

| Código | Cuándo |
| --- | --- |
| `200` | Actualizado |
| `400` | Id inválido o datos inválidos |
| `401` | Sin token o token inválido |
| `404` | Usuario no encontrado |

```bash
curl -X PUT https://primera-api-q77n.onrender.com/api/users/<id> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Usuario Actualizado"}'
```

---

## 8. PATCH /api/users/:id

Actualiza **parcialmente** un usuario: solo se modifican los campos enviados. **Requiere token.**

Diferencias con PUT:

- `PUT` reemplaza los campos enviados (los omitidos se sobrescriben según el modelo).
- `PATCH` usa `$set`: toca únicamente los campos presentes.
- `PATCH` **no** permite cambiar la contraseña.

**Cuerpo** (al menos uno de los dos campos)

```json
{
  "name": "Solo Nombre"
}
```

**Respuesta `200`** — el usuario actualizado, sin `password`:

```json
{
  "_id": "66f1a2b3c4d5e6f708192a3b",
  "name": "Solo Nombre",
  "email": "demo@example.com",
  "createdAt": "2026-12-06T23:59:12.555Z",
  "updatedAt": "2026-12-07T01:33:02.976Z"
}
```

| Código | Cuándo |
| --- | --- |
| `200` | Actualizado |
| `400` | Id inválido, sin campos editables o intento de cambiar `password` |
| `401` | Sin token o token inválido |
| `404` | Usuario no encontrado |

```bash
curl -X PATCH https://primera-api-q77n.onrender.com/api/users/<id> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Solo Nombre"}'
```

---

## 9. DELETE /api/users/:id

Elimina un usuario. **Requiere token.**

**Respuesta `200`**

```json
{ "message": "Usuario eliminado correctamente" }
```

| Código | Cuándo |
| --- | --- |
| `200` | Eliminado |
| `400` | Id inválido |
| `401` | Sin token o token inválido |
| `404` | Usuario no encontrado |

```bash
curl -X DELETE https://primera-api-q77n.onrender.com/api/users/<id> \
  -H "Authorization: Bearer <token>"
```

---

## 10. GET /docs

Swagger UI interactiva. Permite probar cada endpoint desde el navegador.

---

## 11. GET /openapi.json

Especificación OpenAPI 3.0.3 completa (7 rutas, 8 esquemas), consumible por Postman, Insomnia o generadores de clientes.

---

## Errores de autenticación

| Situación | Respuesta |
| --- | --- |
| Sin cabecera `Authorization` | `401 {"message":"Acceso denegado. No se proporcionó un token."}` |
| `Authorization` sin token | `401 {"message":"Token inválido."}` |
| Token vencido o mal firmado | `401 {"message":"Token inválido o expirado."}` |

---

## Flujo típico

```
1. POST /api/users        → registra
2. POST /api/users/login  → devuelve token
3. GET  /api/users        → usa el token en Authorization
4. PUT  /api/users/:id    → usa el token
5. DELETE /api/users/:id  → usa el token
```

---

## Pruebas automatizadas

Suite de 25 pruebas (25/25 pasando en local y en producción):

```bash
# Contra local (API levantada)
node --test-reporter=spec tests/api.test.mjs

# Contra producción
API_BASE_URL=https://primera-api-q77n.onrender.com node --test-reporter=spec tests/api.test.mjs
```

Cubre: salud, documentación, registro, duplicados, login válido/inválido/inexistente, protección JWT (sin token, esquema incorrecto, token basura, token válido), CRUD completo, ids inválidos/inexistentes y rutas inexistentes.

> En Windows con PowerShell, usar `$env:API_BASE_URL="https://..."` antes del comando.

---

## Colección de peticiones HTTP (.http)

Archivo: `docs/primeraApi.http`

Compatible con **VS Code REST Client** y **JetBrains HTTP Client**. Incluye las 20 peticiones del API (salud, documentación, autenticación, CRUD y casos de error).

Para usarlo:

1. Abrí el archivo en el editor con la extensión correspondiente.
2. Elegí el servidor en `@baseUrl` (producción o `http://localhost:3000`).
3. Ejecutá **Login**, copiá el `token` y pegalo en `@token`.
4. Ejecutá el resto de peticiones.

Verificación automatizada de la colección (ejecuta las 20 peticiones contra la API real):

```bash
node tests/http-collection.test.mjs
```
