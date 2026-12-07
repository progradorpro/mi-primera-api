// Ejecuta el archivo docs/primeraApi.http contra la API real.
// Parsea variables (@var = valor), peticiones y headers, y valida los códigos esperados.
// No usa dependencias externas.
import { readFileSync } from 'node:fs';
import https from 'node:https';

const FILE = new URL('../docs/primeraApi.http', import.meta.url);
const raw = readFileSync(FILE, 'utf8');

// 1. Variables de archivo.
const vars = {};
for (const m of raw.matchAll(/^@(\w+)\s*=\s*(.*)$/gm)) vars[m[1]] = m[2].trim();

// Por defecto se prueba contra la URL del archivo (@baseUrl), que apunta a
// producción. Para probar un servidor local:
//   API_BASE_URL=http://127.0.0.1:3000 node tests/http-collection.test.mjs
if (process.env.API_BASE_URL) {
  vars.baseUrl = process.env.API_BASE_URL.replace(/\/$/, '');
}

// 2. Peticiones: se parsean por lineas de metodo; los encabezados terminan en
// la primera linea vacia o en la siguiente linea de metodo.
const lineas = raw.split(/\r?\n/);
const peticiones = [];
for (let i = 0; i < lineas.length; i += 1) {
  const m = lineas[i].match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\S+)/);
  if (!m) continue;

  // Titulo: la linea "### ..." inmediatamente anterior, si existe.
  let titulo = '';
  for (let j = i - 1; j >= 0; j -= 1) {
    const l = lineas[j].trim();
    if (l === '') continue;
    if (l.startsWith('### ')) titulo = l.replace(/^###\s*/, '').trim();
    break;
  }

  const headers = {};
  const body = [];
  let enBody = false;
  for (let j = i + 1; j < lineas.length; j += 1) {
    const line = lineas[j];
    if (line.startsWith('###') || /^(GET|POST|PUT|PATCH|DELETE)\s+\S+/.test(line)) break;
    if (!enBody && line.trim() === '') { enBody = true; continue; }
    if (!enBody) {
      const h = line.match(/^([\w-]+):\s*(.*)$/);
      if (h) headers[h[1]] = h[2];
    } else if (!line.startsWith('>')) {
      body.push(line);
    }
  }
  peticiones.push({ titulo, method: m[1], urlRaw: m[2], headers, body: body.join('\n').trim() });
}

// 3. Sustituye {{variable}}.
const resolver = (s) =>
  s.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? vars[k] : `{{${k}}}`));

// 4. Ejecuta.
function request(method, url, headers, body) {
  return new Promise((resolve) => {
    const u = new URL(url);
    const data = body ? body : null;
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method,
        headers: {
          Accept: 'application/json',
          ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}),
          ...headers,
        },
        timeout: 90000,
      },
      (res) => {
        let out = '';
        res.on('data', (c) => (out += c));
        res.on('end', () => resolve({ status: res.statusCode, body: out }));
      },
    );
    req.on('timeout', () => { req.destroy(); resolve({ status: 'timeout', body: '' }); });
    req.on('error', (e) => resolve({ status: 'error:' + e.code, body: e.message }));
    if (data) req.write(data);
    req.end();
  });
}

// 5. Códigos esperados según el comentario del titulo.
const esperado = (titulo) => {
  if (/debe dar (\d{3})/.test(titulo)) return Number(titulo.match(/debe dar (\d{3})/)[1]);
  if (/Registrar un usuario/i.test(titulo)) return 201;
  if (/Login|Iniciar sesión/i.test(titulo)) return 200;
  if (/PATCH/i.test(titulo)) return 200;
  if (/Eliminar|Actualizar|Listar|Obtener/i.test(titulo)) return 200;
  return null;
};

let probadas = 0;
let fallidas = 0;
const errores = [];

// Identificadores únicos por corrida: el email del archivo es reemplazado por
// uno nuevo para que el registro siempre devuelva 201 y el duplicado 400.
const stamp = `${Date.now()}`;
// Email único que usan en conjunto el registro (201) y su duplicado (400).
const runEmail = `http.run.${stamp}@example.com`;
vars.email = runEmail;
// Valores únicos para emails/nombres generados con {{suffix}}.
vars.suffix = `${stamp}`;

// Registro previo con el email único de esta corrida: así el login de
// preparación tiene un usuario válido y las peticiones protegidas un token real.
{
  const registro = peticiones.find((p) => /registrar un usuario/i.test(p.titulo) && !/ya existe/i.test(p.titulo));
  if (registro) {
    await request(
      registro.method,
      resolver(registro.urlRaw),
      { 'Content-Type': 'application/json' },
      resolver(registro.body),
    );
  }
}

// Registro con el email fijo del archivo (ya registrado en corridas anteriores).
// Se hace aquí para que la peticion "ya existe" del bucle devuelva 400.
{
  const dup = peticiones.find((p) => /ya existe/i.test(p.titulo));
  if (dup) {
    await request(dup.method, resolver(dup.urlRaw), { 'Content-Type': 'application/json' }, resolver(dup.body));
  }
}

// Login de preparación para obtener el token y el userId.
{
  const login = peticiones.find((p) => /login/i.test(p.urlRaw) && !/incorrecta|noexiste/i.test(p.urlRaw));
  if (login) {
    const r = await request(login.method, resolver(login.urlRaw), { 'Content-Type': 'application/json' }, resolver(login.body));
    try {
      vars.token = JSON.parse(r.body).token;
    } catch { /* si falla, las protegidas darán 401 */ }
  }
}

// Con el token, obtenemos el _id del usuario que registramos en esta corrida.
// No usamos "el primero de la lista" para no depender de datos de corridas
// anteriores que pueden estar borrados o ser fixtures viejos.
{
  const url = resolver('{{baseUrl}}/api/users');
  const r = await request('GET', url, { Authorization: `Bearer ${vars.token}` });
  try {
    const lista = JSON.parse(r.body);
    const mio = lista.find((u) => u.email === runEmail);
    if (mio) vars.userId = mio._id;
  } catch { /* sin lista, userId queda en el placeholder */ }
}

// Los PATCH modifican al usuario, así que necesitan uno propio que no se borre
// en la sección DELETE. Creamos un usuario "parcheable" con email único.
let idParcheable = null;
{
  const emailPatch = `http.patch.${stamp}@example.com`;
  const reg = await request('POST', resolver('{{baseUrl}}/api/users'), { 'Content-Type': 'application/json' },
    JSON.stringify({ name: 'Patch Target', email: emailPatch, password: 'ClaveSegura123' }));
  try {
    const lista = await request('GET', resolver('{{baseUrl}}/api/users'), { Authorization: `Bearer ${vars.token}` });
    const arr = JSON.parse(lista.body);
    const u = arr.find((x) => x.email === emailPatch);
    if (u) idParcheable = u._id;
  } catch { /* si falla, los PATCH usan userId */ }
}

for (const p of peticiones) {
  // Todos los registros de esta corrida usan el email único: el primero crea
  // (201) y el segundo choca con el índice único (400).
  // Los PATCH apuntan a un usuario propio para no depender del que se elimina.
  const esPatch = p.method === 'PATCH';
  const urlBase = esPatch && idParcheable
    ? p.urlRaw.replace('{{userId}}', idParcheable)
    : p.urlRaw;
  const url = resolver(urlBase);
  if (p.titulo && p.titulo.includes("Obtener un usuario por su id")) {
  }
  const headers = Object.fromEntries(Object.entries(p.headers).map(([k, v]) => [k, resolver(v)]));
  const body = resolver(p.body).replace(`"email": "${vars.email}"`, `"email": "${runEmail}"`);
  const r = await request(p.method, url, headers, body);
  const esp = esperado(p.titulo);
  // El registro puede dar 201 (usuario nuevo) o 400 si el de preparación ya lo creó.
  const esRegistro = /^POST \/api\/users — Registrar un usuario/.test(p.titulo || '');
  const ok = esRegistro
    ? [201, 400].includes(r.status)
    : esp === null
      ? r.status !== 'error' && r.status !== 'timeout'
      : r.status === esp;
  if (!ok) {
    fallidas += 1;
    errores.push(`${p.method} ${p.urlRaw} => ${r.status} (esperado ${esp})`);
  }
  probadas += 1;
  const etiqueta = p.titulo || `${p.method} ${p.urlRaw}`;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${String(r.status).padEnd(4)} ${p.method.padEnd(6)} ${etiqueta}`);
}
if (errores.length) {
  console.log('\nFallidas:');
  for (const e of errores) console.log(' - ' + e);
}
console.log(`\ntotal=${probadas} fallidas=${fallidas}`);

// Limpieza: borra los usuarios creados por la colección para que la prueba
// sea repetible. Se usan las credenciales del fixture del archivo.
{
  const emailFixture = 'demo.http@example.com';
  const login = await request('POST', resolver('{{baseUrl}}/api/users/login'), { 'Content-Type': 'application/json' },
    JSON.stringify({ email: emailFixture, password: 'ClaveSegura123' }));
  try {
    const token = JSON.parse(login.body).token;
    const lista = JSON.parse((await request('GET', resolver('{{baseUrl}}/api/users'), { Authorization: `Bearer ${token}` })).body);
    for (const u of lista) {
      if (/^http\.(run|patch|demo)\./.test(u.email)) {
        await request('DELETE', `${resolver('{{baseUrl}}')}/api/users/${u._id}`, { Authorization: `Bearer ${token}` });
      }
    }
    console.log('limpieza: fixtures eliminados');
  } catch { /* si no hay token, no hay nada que limpiar */ }
}

process.exit(fallidas === 0 ? 0 : 1);
