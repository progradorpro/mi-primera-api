# primeraApi

Este proyecto es una API básica creada con Node.js, Express, MongoDB, Mongoose, JWT y bcrypt.

Su objetivo es enseñar, de forma muy sencilla, cómo funciona una aplicación backend que permite registrar usuarios, iniciar sesión, consultar usuarios y proteger algunas rutas con autenticación.

## 🌐 API en producción

| Recurso | URL |
| --- | --- |
| API | **https://primera-api-q77n.onrender.com** |
| Swagger UI | https://primera-api-q77n.onrender.com/docs |
| Especificación OpenAPI | https://primera-api-q77n.onrender.com/openapi.json |
| Health check | https://primera-api-q77n.onrender.com/health |

```http
GET https://primera-api-q77n.onrender.com/api/users
Authorization: Bearer <token>
```

> Plan free de Render: el servicio se suspende tras ~15 minutos sin tráfico. La primera petición después de eso puede tardar 30-60 segundos.

Este README ha sido escrito como una guía de estudio para principiantes. Si lo lees con atención, podrás entender todo el flujo del proyecto desde que llega una petición HTTP hasta que se devuelve una respuesta.

---

## 1. ¿Qué es este proyecto?

Esta API funciona como un servidor web que recibe peticiones desde un cliente, por ejemplo desde Insomnia, Postman o un frontend.

Las peticiones pueden ser de varios tipos:

- GET: para consultar información.
- POST: para crear recursos.
- PUT: para actualizar recursos.
- DELETE: para borrar recursos.

En este proyecto, el recurso principal es el usuario.

---

## 2. Tecnologías utilizadas

Este proyecto usa las siguientes tecnologías:

- Node.js: entorno de ejecución para JavaScript en el servidor.
- Express: framework para crear servidores web y definir rutas.
- MongoDB: base de datos NoSQL donde se almacenan los usuarios.
- Mongoose: librería para trabajar con MongoDB de forma más sencilla en Node.js.
- JWT: JSON Web Token, usado para autenticación.
- bcryptjs: librería para encriptar contraseñas.
- dotenv: permite leer variables de entorno desde un archivo .env.
- cors: permite aceptar peticiones desde otros orígenes.

---

## 3. Arquitectura del proyecto

El proyecto está organizado por carpetas para separar responsabilidades.

- config/: contiene la configuración del proyecto, como la conexión a MongoDB.
- controllers/: contiene la lógica de cada operación, por ejemplo registrar o iniciar sesión.
- middlewares/: contiene funciones intermedias que verifican permisos o datos antes de continuar.
- models/: define la estructura de los datos que se guardan en MongoDB.
- routes/: define las rutas disponibles de la API.

La idea de esta estructura es sencilla: cada carpeta tiene una tarea específica.

---

## 4. Explicación de cada carpeta y archivo

### 4.1 index.js

Este es el punto de entrada de la aplicación.

Aquí ocurre lo siguiente:

1. Se importan las librerías necesarias.
2. Se carga la configuración del entorno.
3. Se crea el servidor Express.
4. Se conecta a MongoDB.
5. Se registran las rutas de usuarios.
6. Se inicia el servidor y queda escuchando peticiones.

### 4.2 config/db.js

Este archivo se encarga de conectar la aplicación con MongoDB.

Usa Mongoose para abrir la conexión con la base de datos utilizando una cadena de conexión guardada en una variable de entorno.

### 4.3 controllers/user.controller.js

Aquí está la lógica de negocio del proyecto.

Cada función controla una acción específica:

- getUsers: obtener todos los usuarios.
- getUserById: obtener un usuario por su id.
- createUser: registrar un usuario nuevo.
- updateUser: actualizar un usuario (PUT).
- patchUser: actualizar parcialmente un usuario (PATCH, sin contraseña).
- deleteUser: eliminar un usuario.
- loginUser: iniciar sesión y generar un token JWT.

> Ninguna respuesta devuelve el hash de la contraseña.

### 4.4 middlewares/auth.middlewares.js

Este archivo contiene un middleware de autenticación.

Su objetivo es revisar si la petición trae un token JWT válido antes de permitir el acceso a ciertas rutas.

### 4.5 models/user.model.js

Define cómo debe verse un usuario dentro de MongoDB.

Aquí se indican campos como:

- name
- email
- password

Además, se establecen reglas como que el email sea obligatorio y único.

### 4.6 routes/user.routes.js

Aquí se definen las rutas públicas y protegidas de la API.

Por ejemplo:

- POST /api/users/ para registrar un usuario.
- POST /api/users/login para iniciar sesión.
- GET /api/users/ para consultar usuarios.
- GET /api/users/:id para obtener un usuario por id.
- PUT /api/users/:id para actualizar.
- PATCH /api/users/:id para actualizar parcialmente.
- DELETE /api/users/:id para eliminar.

---

## 5. Instalación

1. Abre la terminal en la carpeta del proyecto.
2. Ejecuta este comando:

```bash
npm install
```

Este comando instala todas las dependencias necesarias.

---

## 6. Dependencias

Estas dependencias están definidas en package.json:

- express: crea el servidor.
- mongoose: conecta y trabaja con MongoDB.
- dotenv: carga variables de entorno.
- cors: permite peticiones desde distintos orígenes.
- bcryptjs: encripta contraseñas.
- jsonwebtoken: crea y verifica tokens JWT.
- nodemon: reinicia el servidor automáticamente durante el desarrollo.

---

## 7. Variables de entorno

La configuración real vive en **Render**, no en el repo. Las variables necesarias son:

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `MONGO_URI` | Sí | Cadena de conexión a MongoDB Atlas. |
| `JWT_SECRET` | Sí | Secreto con el que se firman los tokens (largo y aleatorio). |
| `MONGO_DB_NAME` | No | Base dentro del clúster (por defecto `primeraApi`). |
| `PORT` | No | Render lo inyecta automáticamente. |

> Importante: nunca subas `MONGO_URI` ni `JWT_SECRET` al repositorio. En Render se cargan en **Environment**.

Para desarrollo local, copiá `.env.example` a `.env` y completá los valores:

```bash
cp .env.example .env
```

```env
PORT=3000
MONGO_URI=mongodb+srv://USUARIO:PASSWORD@cluster0.xxxxx.mongodb.net/primeraApi?retryWrites=true&w=majority
JWT_SECRET=mi_secreto_super_seguro
```

### Explicación de cada variable

- `PORT`: puerto donde correrá la API (en Render lo define la plataforma).
- `MONGO_URI`: dirección de conexión a MongoDB Atlas.
- `JWT_SECRET`: cadena secreta usada para firmar los tokens JWT.

---

## 8. Cómo ejecutar el proyecto

La API ya está desplegada y es la forma recomendada de usarla:

**https://primera-api-q77n.onrender.com**

Para correrlo en tu equipo hace falta el archivo `.env` (ver sección 7). Luego:

```bash
npm install
npm start
```

Para desarrollo con reinicio automático:

```bash
npm run dev
```

Si todo está bien, verás en la consola:

```bash
✅ MongoDB conectado correctamente (base: primeraApi)
Servidor ejecutándose en el puerto 3000
```

> En el plan free de Render el servicio se suspende tras ~15 minutos sin tráfico. La primera petición después de eso puede tardar 30-60 segundos.

---

## 9. Cómo probar la API con Insomnia o Postman

La API pública está en:

```
https://primera-api-q77n.onrender.com
```

### Recomendación

- Usa Postman, Insomnia o la Swagger UI interactiva: **https://primera-api-q77n.onrender.com/docs**
- Configura la URL base como: `https://primera-api-q77n.onrender.com/api/users`
- Añade el header `Content-Type: application/json` cuando envíes datos.
- En rutas protegidas, agrega `Authorization: Bearer <token>`.

También podés importar la colección lista: `postman/primeraApi.postman_collection.json` (ya apunta a la URL de producción) o usar `docs/primeraApi.http`.

Para probar contra un servidor local, reemplazá la URL por `http://localhost:3000`.

---

## 10. Rutas disponibles

Todas las rutas se resuelven contra la URL base de producción:

```
https://primera-api-q77n.onrender.com
```

### 10.1 GET /

Esta ruta comprueba que la API funciona.

Ejemplo:

```http
GET https://primera-api-q77n.onrender.com/
```

Respuesta esperada:

```json
{
  "mensaje": "API funcionando correctamente"
}
```

### 10.2 POST /api/users/

Registra un nuevo usuario.

Cuerpo de la petición:

```json
{
  "name": "Ana",
  "email": "ana@example.com",
  "password": "123456"
}
```

Respuesta esperada:

```json
{
  "message": "Usuario registrado correctamente"
}
```

### 10.3 POST /api/users/login

Inicia sesión y devuelve un token JWT.

Cuerpo de la petición:

```json
{
  "email": "ana@example.com",
  "password": "123456"
}
```

Respuesta esperada:

```json
{
  "message": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 10.4 GET /api/users/

Obtiene todos los usuarios.

Para usar esta ruta debes enviar el token JWT en el header Authorization.

Ejemplo:

```http
Authorization: Bearer <tu_token>
```

### 10.5 GET /api/users/:id

Obtiene un único usuario por su id. Requiere token.

```http
GET https://primera-api-q77n.onrender.com/api/users/<id>
Authorization: Bearer <tu_token>
```

Respuestas: `200` usuario encontrado, `400` id con formato inválido, `401` sin token, `404` no existe.

### 10.6 PUT /api/users/:id

Actualiza los datos de un usuario existente.

Ejemplo de cuerpo:

```json
{
  "name": "Ana Actualizada",
  "email": "ana.nueva@example.com"
}
```

### 10.7 PATCH /api/users/:id

Actualiza **parcialmente** un usuario: solo los campos enviados.

```json
{
  "name": "Solo Nombre"
}
```

Respuestas: `200` actualizado, `400` id inválido, sin campos o intento de cambiar `password`, `401` sin token, `404` no existe.

### 10.8 DELETE /api/users/:id

Elimina un usuario por su id.

### 10.9 GET /health

Ruta de salud usada por Render y por monitoreos externos. Responde 200 solo si el proceso está vivo y hay conexión con MongoDB.

```json
{
  "estado": "ok",
  "baseDatos": "primeraApi",
  "uptimeSegundos": 32
}
```

### 10.10 Documentación interactiva (Swagger UI)

La API expone su propia documentación:

- **`GET /docs`** → Swagger UI interactiva para probar todos los endpoints desde el navegador.
- **`GET /openapi.json`** → especificación OpenAPI 3.0.3 (7 rutas, 8 esquemas).

**Swagger UI en producción: https://primera-api-q77n.onrender.com/docs**

**Especificación en producción: https://primera-api-q77n.onrender.com/openapi.json**

La interfaz no depende de CDNs externos: el HTML, CSS y JavaScript se sirven desde el propio servidor, así que funciona aunque la plataforma no tenga salida a internet.

También hay una referencia en Markdown en `docs/endpoints.md` y una colección de Postman en `postman/primeraApi.postman_collection.json`.

Para clientes HTTP integrados en el editor (VS Code REST Client o JetBrains) está `docs/primeraApi.http`, con las 30 peticiones y variables de archivo.

Para mantener el servicio despierto y monitoreado desde fuera, ver `docs/uptimerobot.md`.

---

## 11. Conexión con MongoDB Atlas

Este proyecto está preparado para usar un clúster en la nube de MongoDB Atlas en lugar de un MongoDB local.

### 11.1 Obtener la cadena de conexión

1. Entra a https://cloud.mongodb.com y abre tu clúster.
2. Pulsa **Connect** → **Drivers**.
3. Copia la cadena. Tendrá una de estas dos formas:

```text
# Forma SRV (corta, recomendada en la nube)
mongodb+srv://USUARIO:PASSWORD@cluster0.xxxxx.mongodb.net/primeraApi?retryWrites=true&w=majority

# Forma estándar (tres hosts explícitos)
mongodb://USUARIO:PASSWORD@host-00:27017,host-01:27017,host-02:27017/primeraApi?retryWrites=true&w=majority&tls=true&authSource=admin
```

### 11.2 Permitir el acceso de red

En Atlas, ve a **Network Access** y agrega `0.0.0.0/0` para permitir conexiones desde Render (o la IP fija del servicio si la tenés).

### 11.3 Variables que entiende la aplicación

| Variable | Obligatoria | Para qué sirve |
| --- | --- | --- |
| `MONGO_URI` | Sí | Cadena de conexión principal a Atlas. |
| `MONGO_URI_FALLBACK` | No | Cadena alternativa que se prueba si la principal falla. |
| `MONGO_DB_NAME` | No | Nombre de la base (por defecto `primeraApi`). |
| `MONGO_RETRIES` | No | Intentos de conexión por URI (por defecto 5). |
| `MONGO_RETRY_DELAY_MS` | No | Espera entre intentos en ms (por defecto 5000). |
| `JWT_SECRET` | Sí | Secreto para firmar los tokens. |
| `PORT` | No | Puerto; Render lo inyecta automáticamente. |

> La aplicación fija explícitamente el nombre de la base (`MONGO_DB_NAME` / `dbName`), así que nunca cae en la base `test` por accidente.

---

## 12. Despliegue en Render (gratis)

El repositorio incluye `render.yaml`, que describe el servicio.

### 12.1 Pasos

1. Entra a https://render.com y registrate con tu cuenta de GitHub.
2. Pulsa **New +** → **Web Service**.
3. Elige el repositorio `progradorpro/mi-primera-api`.
4. Render detecta `render.yaml`; si lo pide, completá:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`
5. En **Environment Variables** carga:
   - `MONGO_URI` → tu cadena de Atlas (la SRV sirve).
   - `JWT_SECRET` → una cadena larga y aleatoria. Podés generar una con:
     ```bash
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
6. Pulsa **Deploy**. El primer build tarda unos minutos.
7. Cuando el estado sea **Live**, la URL será algo como:

```text
https://primera-api-q77n.onrender.com
```

### 12.2 Verificar el despliegue

```http
GET https://primera-api-q77n.onrender.com/health
```

Si responde `{ "estado": "ok" }`, la API está viva y conectada a Atlas.

> En el plan gratuito de Render el servicio se suspende tras un rato sin tráfico. La primera petición después de eso tarda unos 30-60 segundos en responder.

> Si el build falla, abrí **Logs**. El error más común es una `MONGO_URI` mal copiada (contraseña sin URL-encoding o base inexistente).

---

## 13. Probar la API con Postman

La colección está lista para importar: `postman/primeraApi.postman_collection.json`.

### 13.1 Importar

1. Abre Postman → **Import** → selecciona el archivo `postman/primeraApi.postman_collection.json`.
2. La variable `baseUrl` ya está configurada con la URL de producción:
   `https://primera-api-q77n.onrender.com`
3. Si querés probar un servidor local, cambiá `baseUrl` por `http://localhost:3000`.

### 13.2 Orden de ejecución

1. **Registrar usuario** → crea el usuario con `{{email}}` y `{{password}}`.
2. **Login** → guarda el token automáticamente en `{{token}}`.
3. **Listar usuarios** → usa el token y captura el `_id` en `{{userId}}`.
4. **Actualizar usuario** y **Eliminar usuario** → usan `{{token}}` y `{{userId}}`.

Cada request trae tests que verifican el código HTTP esperado, así que la pestaña **Test Results** indica si todo salió bien.

---

## 14. ¿Qué hace JWT?

JWT significa JSON Web Token.

Es un token digital que sirve para identificar a un usuario de forma segura.

Cuando el usuario inicia sesión correctamente, el servidor crea un token y se lo devuelve.

Luego, en futuras peticiones, el cliente envía ese token para demostrar que está autenticado.

### Flujo de JWT

1. El usuario envía email y password.
2. El servidor verifica que los datos sean correctos.
3. Si todo está bien, crea un JWT.
4. El cliente guarda el token.
5. En rutas protegidas, el cliente envía el token.
6. El servidor verifica si el token es válido.
7. Si sí, permite la operación.

---

## 15. ¿Qué hace bcrypt?

bcrypt es una librería para encriptar contraseñas.

No se guarda la contraseña en texto plano, sino un hash.

Esto mejora mucho la seguridad porque aunque alguien acceda a la base de datos, no verá las contraseñas reales.

En este proyecto:

- Cuando un usuario se registra, la contraseña se encripta.
- Cuando intenta iniciar sesión, la contraseña ingresada se compara con la contraseña guardada.

---

## 16. Flujo completo del programa

Este es el recorrido completo de una petición en esta API.

### 16.1 Cuando inicia el servidor

1. Se ejecuta index.js.
2. Se carga dotenv.
3. Se crea la aplicación Express.
4. Se conecta a MongoDB con Mongoose.
5. Se registran las rutas.
6. El servidor queda esperando peticiones.

### 16.2 Cuando llega una petición

1. El cliente envía una petición HTTP.
2. Express recibe la solicitud.
3. La ruta correspondiente decide qué hacer.
4. Si la ruta está protegida, se ejecuta el middleware de autenticación.
5. Si el token es válido, se continúa al controlador.
6. El controlador usa el modelo User para interactuar con MongoDB.
7. MongoDB devuelve o guarda los datos.
8. El controlador prepara una respuesta.
9. El servidor la devuelve al cliente en formato JSON.

---

## 17. Ejemplo de flujo con registro

1. El cliente envía una petición POST a /api/users/ con name, email y password.
2. La ruta llama a createUser.
3. El controlador revisa si el correo ya existe.
4. Si no existe, encripta la contraseña con bcrypt.
5. Crea un usuario con el modelo User.
6. Guarda el usuario en MongoDB.
7. Responde con un mensaje de éxito.

---

## 18. Ejemplo de flujo con login

1. El cliente envía email y password a /api/users/login.
2. El controlador busca al usuario en MongoDB.
3. Compara la contraseña con bcrypt.
4. Si coincide, crea un JWT.
5. Devuelve el token al cliente.
6. El cliente puede usar ese token en rutas protegidas.

---

## 19. Posibles errores comunes

- Error de conexión a MongoDB: revisa MONGO_URI.
- Error de token inválido: revisa el header Authorization.
- Error 400 al registrar: quizá el correo ya existe.
- Error 404 al iniciar sesión: el usuario no existe.
- Error de contraseña incorrecta: la contraseña no coincide.

---

## 20. Buenas prácticas

- Mantén tus secretos en .env.
- Nunca guardes contraseñas en texto plano.
- Usa JWT solo para autenticación.
- Protege las rutas sensibles con middleware.
- Usa mensajes de error claros.
- Prueba la API con herramientas como Insomnia o Postman.

---

## 21. Conclusión

Este proyecto es una excelente base para aprender cómo crear una API moderna con Node.js y Express.

Aquí has visto cómo:

- crear un servidor web,
- definir rutas,
- trabajar con MongoDB,
- usar Mongoose,
- proteger rutas con JWT,
- y guardar contraseñas de forma segura con bcrypt.

Si entiendes este proyecto, ya estás dando un gran paso para convertirte en un desarrollador backend.
