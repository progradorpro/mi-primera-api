// Suite de pruebas exhaustiva de la API.
//
// Usa el test runner nativo de Node (node:test) y fetch, sin dependencias externas.
// Se puede ejecutar contra local o contra producción:
//
//   node --test tests/api.test.mjs
//   API_BASE_URL=https://primera-api-q77n.onrender.com node --test tests/api.test.mjs
//
// Requiere que la API esté levantada y conectada a MongoDB.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";

const BASE = (process.env.API_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");

// Identificadores únicos para no chocar con datos existentes.
const stamp = `${Date.now()}`;
const email = `test.suite.${stamp}@example.com`;
const password = "ClaveSegura123";

// Estado compartido entre pruebas.
const ctx = { token: null, userId: null };

// Utilidad para hacer peticiones y devolver estado + cuerpo parseado.
async function call(path, { method = "GET", body, token, headers = {} } = {}) {
  const h = { Accept: "application/json", ...headers };
  const init = { method, headers: h };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined) {
    h["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, body: json, raw: text };
}

// ---------------------------------------------------------------------------
// Salud
// ---------------------------------------------------------------------------
describe("Salud", () => {
  test("GET / responde mensaje de funcionamiento", async () => {
    const r = await call("/");
    assert.equal(r.status, 200);
    assert.equal(r.body.mensaje, "API funcionando correctamente");
  });

  test("GET /health reporta base conectada", async () => {
    const r = await call("/health");
    assert.equal(r.status, 200);
    assert.equal(r.body.estado, "ok");
    assert.equal(r.body.baseDatos, "primeraApi");
    assert.ok(Number.isInteger(r.body.uptimeSegundos));
  });
});

// ---------------------------------------------------------------------------
// Documentación
// ---------------------------------------------------------------------------
describe("Documentación", () => {
  test("GET /openapi.json devuelve OpenAPI válido", async () => {
    const r = await call("/openapi.json");
    assert.equal(r.status, 200);
    assert.equal(r.body.openapi.startsWith("3."), true);
    assert.ok(r.body.paths["/api/users"]);
    assert.ok(r.body.paths["/api/users/login"]);
    assert.ok(r.body.paths["/api/users/{id}"]);
  });

  test("GET /docs sirve Swagger UI", async () => {
    const res = await fetch(`${BASE}/docs`);
    const html = await res.text();
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") || "", /text\/html/);
    assert.match(html, /Documentación interactiva/);
    assert.match(html, /const SPEC = \{/);
  });

  test("OpenAPI declara todos los esquemas esperados", async () => {
    const r = await call("/openapi.json");
    const schemas = Object.keys(r.body.components.schemas);
    for (const nombre of ["Usuario", "RegistroRequest", "LoginRequest", "ActualizarRequest", "LoginResponse", "SaludResponse", "Error", "Mensaje"]) {
      assert.ok(schemas.includes(nombre), `falta el esquema ${nombre}`);
    }
  });
});

// ---------------------------------------------------------------------------
// Autenticación
// ---------------------------------------------------------------------------
describe("Autenticación", () => {
  test("POST /api/users registra un usuario nuevo", async () => {
    const r = await call("/api/users", { method: "POST", body: { name: "Suite Test", email, password } });
    assert.equal(r.status, 201);
    assert.equal(r.body.message, "Usuario registrado correctamente");
  });

  test("POST /api/users rechaza email duplicado con 400", async () => {
    const r = await call("/api/users", { method: "POST", body: { name: "Duplicado", email, password } });
    assert.equal(r.status, 400);
    assert.match(r.body.message, /ya está registrado/i);
  });

  test("POST /api/users/login con credenciales válidas devuelve JWT", async () => {
    const r = await call("/api/users/login", { method: "POST", body: { email, password } });
    assert.equal(r.status, 200);
    assert.equal(r.body.message, "Login exitoso");
    assert.equal(typeof r.body.token, "string");
    assert.equal(r.body.token.split(".").length, 3, "el token debe tener 3 partes");
    ctx.token = r.body.token;
  });

  test("POST /api/users/login con contraseña incorrecta devuelve 401", async () => {
    const r = await call("/api/users/login", { method: "POST", body: { email, password: "incorrecta" } });
    assert.equal(r.status, 401);
    assert.match(r.body.message, /incorrecta/i);
  });

  test("POST /api/users/login con usuario inexistente devuelve 404", async () => {
    const r = await call("/api/users/login", { method: "POST", body: { email: `noexiste.${stamp}@example.com`, password } });
    assert.equal(r.status, 404);
    assert.match(r.body.message, /no encontrado/i);
  });
});

// ---------------------------------------------------------------------------
// Rutas protegidas
// ---------------------------------------------------------------------------
describe("Protección con JWT", () => {
  test("GET /api/users sin token devuelve 401", async () => {
    const r = await call("/api/users");
    assert.equal(r.status, 401);
  });

  test("GET /api/users con esquema distinto de Bearer devuelve 401", async () => {
    const r = await call("/api/users", { headers: { Authorization: "Basic abc123" } });
    assert.equal(r.status, 401);
  });

  test("GET /api/users con token basura devuelve 401", async () => {
    const r = await call("/api/users", { headers: { Authorization: "Bearer esto.no.es.unjwt" } });
    assert.equal(r.status, 401);
  });

  test("GET /api/users con token válido devuelve la lista", async () => {
    const r = await call("/api/users", { token: ctx.token });
    assert.equal(r.status, 200);
    assert.ok(Array.isArray(r.body));
    const encontrado = r.body.find((u) => u.email === email);
    assert.ok(encontrado, "el usuario registrado debe aparecer en la lista");
    assert.equal(encontrado.password === password, false, "la contraseña no debe devolverse en texto plano");
    ctx.userId = encontrado._id;
  });
});

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------
describe("CRUD de usuarios", () => {
  test("PUT /api/users/:id actualiza el nombre", async () => {
    assert.ok(ctx.userId, "se necesita el id capturado antes");
    const r = await call(`/api/users/${ctx.userId}`, { method: "PUT", token: ctx.token, body: { name: "Suite Actualizado" } });
    assert.equal(r.status, 200);
    assert.equal(r.body.name, "Suite Actualizado");
  });

  test("PUT /api/users/:id con id inexistente devuelve 404", async () => {
    const r = await call("/api/users/000000000000000000000000", { method: "PUT", token: ctx.token, body: { name: "Nadie" } });
    assert.equal(r.status, 404);
  });

  test("PUT /api/users/:id con id inválido devuelve 400", async () => {
    const r = await call("/api/users/no-es-un-id", { method: "PUT", token: ctx.token, body: { name: "X" } });
    assert.equal(r.status, 400);
  });

  test("PUT /api/users/:id sin token devuelve 401", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "PUT", body: { name: "Sin token" } });
    assert.equal(r.status, 401);
  });

  test("GET /api/users/:id devuelve el usuario sin password", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { token: ctx.token });
    assert.equal(r.status, 200);
    assert.equal(r.body._id, ctx.userId);
    assert.equal(r.body.name, "Suite Actualizado");
    assert.equal("password" in r.body, false, "no debe exponer el hash de la contraseña");
  });

  test("GET /api/users/:id sin token devuelve 401", async () => {
    const r = await call(`/api/users/${ctx.userId}`);
    assert.equal(r.status, 401);
  });

  test("GET /api/users/:id con id inválido devuelve 400", async () => {
    const r = await call("/api/users/no-es-un-id", { token: ctx.token });
    assert.equal(r.status, 400);
    assert.match(r.body.message, /inválido/i);
  });

  test("GET /api/users/:id inexistente devuelve 404", async () => {
    const r = await call("/api/users/000000000000000000000000", { token: ctx.token });
    assert.equal(r.status, 404);
  });

  test("PATCH /api/users/:id actualiza solo el nombre", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "PATCH", token: ctx.token, body: { name: "Parcial" } });
    assert.equal(r.status, 200);
    assert.equal(r.body.name, "Parcial");
    assert.equal(r.body.email, email, "el email no debe cambiar");
    assert.equal("password" in r.body, false);
  });

  test("PATCH /api/users/:id rechaza cambiar la contraseña con 400", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "PATCH", token: ctx.token, body: { password: "OtraClave123" } });
    assert.equal(r.status, 400);
    assert.match(r.body.message, /contraseña/i);
  });

  test("PATCH /api/users/:id sin campos devuelve 400", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "PATCH", token: ctx.token, body: {} });
    assert.equal(r.status, 400);
  });

  test("PATCH /api/users/:id sin token devuelve 401", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "PATCH", body: { name: "x" } });
    assert.equal(r.status, 401);
  });

  test("PATCH /api/users/:id inexistente devuelve 404", async () => {
    const r = await call("/api/users/000000000000000000000000", { method: "PATCH", token: ctx.token, body: { name: "x" } });
    assert.equal(r.status, 404);
  });

  test("DELETE /api/users/:id sin token devuelve 401", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "DELETE" });
    assert.equal(r.status, 401);
  });

  test("DELETE /api/users/:id elimina el usuario", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "DELETE", token: ctx.token });
    assert.equal(r.status, 200);
    assert.match(r.body.message, /eliminado/i);
  });

  test("DELETE /api/users/:id repetido devuelve 404", async () => {
    const r = await call(`/api/users/${ctx.userId}`, { method: "DELETE", token: ctx.token });
    assert.equal(r.status, 404);
  });

  test("GET /api/users ya no incluye al usuario eliminado", async () => {
    const r = await call("/api/users", { token: ctx.token });
    assert.equal(r.status, 200);
    assert.equal(r.body.some((u) => u._id === ctx.userId), false);
  });
});

// ---------------------------------------------------------------------------
// Validaciones de entrada
// ---------------------------------------------------------------------------
describe("Validaciones de entrada", () => {
  test("POST /api/users sin body responde error controlado (no cuelga)", async () => {
    const r = await call("/api/users", { method: "POST", body: {} });
    assert.ok([400, 500].includes(r.status), `esperaba 400/500 y llegó ${r.status}`);
    assert.equal(typeof r.body.message, "string");
  });

  test("POST /api/users con email repetido pero password distinta sigue siendo 400", async () => {
    // Usamos un usuario dedicado: el usuario principal ya fue eliminado por el CRUD.
    const emailDup = `test.dup.${stamp}@example.com`;
    const primero = await call("/api/users", { method: "POST", body: { name: "Dup Uno", email: emailDup, password } });
    assert.equal(primero.status, 201, "el usuario base para la prueba debe crearse");

    const r = await call("/api/users", { method: "POST", body: { name: "Dup Dos", email: emailDup, password: "OtraClave123" } });
    assert.equal(r.status, 400);
    assert.match(r.body.message, /ya está registrado/i);
  });

  test("rutas inexistentes devuelven 404", async () => {
    const r = await call("/api/inexistente");
    assert.equal(r.status, 404);
  });
});

// ---------------------------------------------------------------------------
// Limpieza: borra los usuarios creados por esta corrida.
// ---------------------------------------------------------------------------
after(async () => {
  const r = await call("/api/users/login", { method: "POST", body: { email, password } });
  const token = r.body && r.body.token;
  const prefixos = [`test.suite.${stamp}@`, `test.dup.${stamp}@`];

  // Si el usuario principal ya no existe, no hay token: limpiamos solo lo posible.
  const login = token
    ? token
    : (await call("/api/users/login", { method: "POST", body: { email: `test.dup.${stamp}@example.com`, password } })).body?.token;

  if (!login) return;
  const lista = await call("/api/users", { token: login });
  if (!Array.isArray(lista.body)) return;
  for (const u of lista.body) {
    if (prefixos.some((p) => String(u.email).startsWith(p))) {
      await call(`/api/users/${u._id}`, { method: "DELETE", token: login });
    }
  }
});
