// Módulo de documentación de la API.
//
// Expone dos rutas:
//   GET /openapi.json -> la especificación OpenAPI tal cual está en docs/openapi.json
//   GET /docs         -> una interfaz Swagger UI para explorar y probar la API
//
// La interfaz no depende de CDNs externos: todo el HTML, CSS y JavaScript
// se sirve desde este mismo proceso, así funciona aunque el hosting no tenga
// salida a internet y no puede romper el build con dependencias de terceros.
import express from "express";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Leemos la especificación una sola vez al cargar el módulo.
// Si el archivo no existe, el error es explícito y no rompe el arranque de la API.
let specRaw = "{}";
try {
  specRaw = readFileSync(join(__dirname, "openapi.json"), "utf8");
} catch (error) {
  console.error(`⚠️  No se pudo leer docs/openapi.json: ${error.message}`);
}

const router = express.Router();

// La especificación como JSON.
router.get("/openapi.json", (req, res) => {
  res.type("application/json").send(specRaw);
});

// Interfaz de documentación.
router.get("/docs", (req, res) => {
  res.type("text/html").send(renderDocsHtml());
});

// Genera el HTML de Swagger UI.
// El JSON de la especificación se inyecta dentro del script como una constante,
// así la página no necesita pedirla por red.
function renderDocsHtml() {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>primeraApi · Documentación</title>
<style>
  :root { --bg:#0f172a; --panel:#1e293b; --line:#334155; --text:#e2e8f0; --muted:#94a3b8; --accent:#38bdf8; --ok:#22c55e; --warn:#f59e0b; --err:#ef4444; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--text); line-height:1.5; }
  header { padding:18px 24px; border-bottom:1px solid var(--line); display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; }
  header h1 { font-size:18px; margin:0; }
  header a { color:var(--accent); text-decoration:none; font-size:13px; }
  .tag { font-size:11px; text-transform:uppercase; letter-spacing:.08em; color:var(--muted); margin:22px 24px 8px; }
  .op { border:1px solid var(--line); border-radius:8px; margin:8px 24px; overflow:hidden; background:var(--panel); }
  .op summary { cursor:pointer; padding:10px 14px; display:flex; gap:12px; align-items:center; list-style:none; }
  .op summary::-webkit-details-marker { display:none; }
  .method { font-weight:700; font-size:12px; padding:2px 8px; border-radius:4px; color:#0f172a; min-width:64px; text-align:center; }
  .GET { background:#22c55e; } .POST { background:#38bdf8; } .PUT { background:#f59e0b; } .DELETE { background:#ef4444; }
  .path { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size:13px; }
  .desc { color:var(--muted); font-size:13px; margin-left:auto; }
  .body { padding:0 14px 14px; border-top:1px solid var(--line); }
  .body p { font-size:13px; color:var(--muted); }
  .row { display:flex; gap:8px; flex-wrap:wrap; margin:10px 0; }
  textarea { flex:1; min-height:120px; background:#0b1220; color:var(--text); border:1px solid var(--line); border-radius:6px; padding:10px; font-family: ui-monospace, Consolas, monospace; font-size:12px; }
  input[type=text], input[type=password] { flex:1; min-width:220px; background:#0b1220; color:var(--text); border:1px solid var(--line); border-radius:6px; padding:8px; font-family: ui-monospace, Consolas, monospace; font-size:12px; }
  button { background:var(--accent); color:#0f172a; border:0; border-radius:6px; padding:8px 14px; font-weight:700; cursor:pointer; font-size:12px; }
  button.secondary { background:#475569; color:var(--text); }
  pre { background:#0b1220; border:1px solid var(--line); border-radius:6px; padding:10px; overflow:auto; font-size:12px; max-height:320px; }
  .meta { font-size:12px; color:var(--muted); }
  .ok { color:var(--ok); } .bad { color:var(--err); }
  .schemas { margin:0 24px 40px; font-size:13px; }
  .schemas h3 { margin:20px 0 6px; font-size:14px; }
</style>
</head>
<body>
<header>
  <div>
    <h1>primeraApi · Documentación interactiva</h1>
    <div class="meta">OpenAPI 3.0.3 · <a href="/openapi.json" target="_blank">/openapi.json</a></div>
  </div>
  <div class="meta">
    Servidor activo: <strong id="server"></strong>
  </div>
</header>
<div id="content"></div>
<footer class="schemas" id="schemas"></footer>
<script>
const SPEC = ${specRaw};

// Elegimos el servidor que corresponde al lugar desde donde se abre la página.
const sameOrigin = window.location.origin;
const base = (SPEC.servers || []).find((s) => s.url.startsWith(sameOrigin)) || (SPEC.servers || [])[0];
const BASE_URL = base ? base.url : sameOrigin;
document.getElementById("server").textContent = BASE_URL;

const methodClass = { get: "GET", post: "POST", put: "PUT", delete: "DELETE", patch: "PATCH" };
const content = document.getElementById("content");

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) node.append(c);
  return node;
}

function statusClass(code) {
  if (!code) return "";
  if (code < 300) return "ok";
  return "bad";
}

function operationCard(path, method, op) {
  const details = el("details", { class: "op" });
  const summary = el("summary", {}, [
    el("span", { class: "method " + (methodClass[method] || "") }, method.toUpperCase()),
    el("span", { class: "path" }, path),
    el("span", { class: "desc" }, op.summary || ""),
  ]);
  details.append(summary);

  const body = el("div", { class: "body" });
  if (op.description) body.append(el("p", {}, op.description));

  // Header de autorización para rutas protegidas.
  let authInput = null;
  if ((op.security || []).some((s) => s.bearerAuth)) {
    authInput = el("input", { type: "text", placeholder: "Bearer <token JWT> (opcional si ya hiciste login)" });
    body.append(el("div", { class: "row" }, [authInput]));
  }

  // Parámetros de ruta.
  const pathParams = (op.parameters || []).filter((p) => p.in === "path");
  const paramInputs = {};
  for (const p of pathParams) {
    const input = el("input", { type: "text", placeholder: p.name + " (" + (p.example || "valor") + ")" });
    paramInputs[p.name] = input;
    body.append(el("div", { class: "row" }, [el("span", { class: "meta" }, p.name + ":"), input]));
  }

  // Cuerpo de la petición.
  let bodyArea = null;
  const requestBody = op.requestBody;
  if (requestBody) {
    const media = requestBody.content && requestBody.content["application/json"];
    const schemaRef = media && media.schema && media.schema.$ref;
    const schemaName = schemaRef ? schemaRef.split("/").pop() : null;
    const example = schemaName && SPEC.components.schemas[schemaName]
      ? JSON.stringify(buildExample(SPEC.components.schemas[schemaName]), null, 2)
      : "{}";
    bodyArea = el("textarea", { spellcheck: "false" });
    bodyArea.value = example;
    body.append(el("div", { class: "row" }, [bodyArea]));
  }

  const sendBtn = el("button", {}, "Probar");
  const resultPre = el("pre", {}, "");
  const resultMeta = el("div", { class: "meta" }, "");
  body.append(el("div", { class: "row" }, [sendBtn, resultMeta]));
  body.append(resultPre);
  sendBtn.addEventListener("click", async () => {
    let url = BASE_URL.replace(/\\/$/, "") + path;
    for (const [name, input] of Object.entries(paramInputs)) {
      url = url.replace("{" + name + "}", encodeURIComponent(input.value.trim()));
    }
    const headers = { Accept: "application/json" };
    if (authInput && authInput.value.trim()) {
      headers.Authorization = authInput.value.trim();
    }
    const init = { method: method.toUpperCase(), headers };
    if (bodyArea) {
      headers["Content-Type"] = "application/json";
      init.body = bodyArea.value;
    }
    resultMeta.textContent = "Enviando…";
    resultPre.textContent = "";
    const started = performance.now();
    try {
      const res = await fetch(url, init);
      const ms = Math.round(performance.now() - started);
      const text = await res.text();
      let pretty = text;
      try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch {}
      resultMeta.innerHTML = '<strong class="' + statusClass(res.status) + '">' + res.status + " " + res.statusText + "</strong> · " + ms + " ms";
      resultPre.textContent = pretty;
      // Atajo: si fue un login exitoso, ofrecemos guardar el token para las demás operaciones.
      try {
        const parsed = JSON.parse(text);
        if (parsed.token) {
          resultMeta.innerHTML += ' · <a href="#" id="useToken" style="color:var(--accent)">usar este token en la página</a>';
          setTimeout(() => {
            const link = document.getElementById("useToken");
            if (link) link.addEventListener("click", (e) => {
              e.preventDefault();
              window.__token = parsed.token;
              document.querySelectorAll('input[placeholder^="Bearer"]').forEach((i) => (i.value = "Bearer " + parsed.token));
              resultMeta.innerHTML += " · <span class='ok'>token aplicado</span>";
            });
          }, 0);
        }
      } catch {}
    } catch (error) {
      resultMeta.innerHTML = '<strong class="bad">Error de red</strong>';
      resultPre.textContent = String(error);
    }
  });

  details.append(body);
  return details;
}

function buildExample(schema) {
  if (!schema || typeof schema !== "object") return {};
  if (schema.$ref) {
    const name = schema.$ref.split("/").pop();
    return buildExample(SPEC.components.schemas[name]);
  }
  if (schema.type === "array") return [buildExample(schema.items)];
  const out = {};
  for (const [key, value] of Object.entries(schema.properties || {})) {
    if (value.example !== undefined) out[key] = value.example;
    else if (value.type === "array") out[key] = [];
    else if (value.type === "object") out[key] = buildExample(value);
    else out[key] = "";
  }
  return out;
}

// Agrupamos las operaciones por tag.
const groups = {};
for (const [path, methods] of Object.entries(SPEC.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    const tag = (op.tags && op.tags[0]) || "Otros";
    groups[tag] = groups[tag] || [];
    groups[tag].push({ path, method, op });
  }
}
for (const [tag, ops] of Object.entries(groups)) {
  content.append(el("div", { class: "tag" }, tag));
  for (const { path, method, op } of ops) content.append(operationCard(path, method, op));
}

// Sección de schemas.
const schemasBox = document.getElementById("schemas");
schemasBox.append(el("h3", {}, "Esquemas"));
for (const [name, schema] of Object.entries(SPEC.components.schemas)) {
  const details = el("details", { class: "op" });
  details.append(el("summary", {}, [el("span", { class: "path" }, name)]));
  const pre = el("pre", {}, JSON.stringify(schema, null, 2));
  details.append(el("div", { class: "body" }, [pre]));
  schemasBox.append(details);
}
</script>
</body>
</html>`;
}

export default router;
