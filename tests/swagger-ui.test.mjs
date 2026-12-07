// Verifica que el JavaScript de /docs se ejecute sin errores en un DOM mínimo simulado.
import https from 'node:https';

function fetchText(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { timeout: 60000 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve(body));
    }).on('error', reject);
  });
}

const html = await fetchText('https://primera-api-q77n.onrender.com/docs');
const match = html.match(/<script>([\s\S]*?)<\/script>/);
if (!match) {
  console.log('FAIL: no se encontró el bloque <script>');
  process.exit(1);
}
const code = match[1];
console.log('script_len=' + code.length);

// DOM mínimo: cada elemento guarda atributos, hijos y un innerHTML de texto.
class FakeElement {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.attrs = {};
    this._text = '';
    this.className = '';
    this.value = '';
    this.style = {};
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(n) { this.children.push(n); }
  addEventListener() { /* no-op */ }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text + this.children.map((c) => (c && c.textContent) || '').join(''); }
  set innerHTML(v) { this._text = String(v); }
  get innerHTML() { return this._text; }
}

const creados = [];
const document = {
  getElementById(id) {
    if (!document._byId[id]) document._byId[id] = new FakeElement('div');
    return document._byId[id];
  },
  querySelectorAll() { return []; },
  createElement(tag) {
    const el = new FakeElement(tag);
    creados.push(el);
    return el;
  },
  _byId: {},
};
const window = { location: { origin: 'https://primera-api-q77n.onrender.com' }, __token: null };
const performance = { now: () => Date.now() };
const fetchMock = async () => ({ ok: true, status: 200, statusText: 'OK', text: async () => '{}' });

let error = null;
try {
  // Se evalúa el script con las variables globales simuladas.
  const fn = new Function('document', 'window', 'performance', 'fetch', code);
  fn(document, window, performance, fetchMock);
} catch (e) {
  error = e;
}

if (error) {
  console.log('FAIL: el script lanzó un error');
  console.log(error && error.stack ? error.stack.split('\n').slice(0, 6).join('\n') : String(error));
  process.exit(1);
}

const content = document.getElementById('content');
const server = document.getElementById('server');
const schemas = document.getElementById('schemas');
console.log('OK: sin errores de ejecución');
console.log('nodos_creados=' + creados.length);
console.log('server_text=' + server.textContent);
console.log('content_hijos=' + content.children.length);
console.log('schemas_hijos=' + schemas.children.length);

// La UI debe haber renderizado tarjetas (detalles) para las operaciones.
const hayOperaciones = content.children.length > 0 && schemas.children.length > 0;
console.log(hayOperaciones ? 'OK: renderizó operaciones y esquemas' : 'FAIL: no renderizó nada');
process.exit(hayOperaciones ? 0 : 1);
