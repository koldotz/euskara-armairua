// Cuadernos PDF de Hitz-motorra: abre la página de impresión en Chrome sin ventana
// (servida desde la raíz del repo) y la guarda como PDF A4 con números de página.
//
//   node tools/hitz-pdf/sortu.mjs [aditzak] [salida.pdf]
//
// Por defecto: aditzak → docs/pdf/hitz-motorra-aditzak.pdf (docs/ queda fuera del repo público).
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { launchChrome, tab, sleep } from '../../tests/lib/cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const which = process.argv[2] || 'aditzak';
const out = path.resolve(process.argv[3] || path.join(ROOT, 'docs/pdf/hitz-motorra-' + which + '.pdf'));
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;

const chrome = await launchChrome();
try {
  // ancho de pantalla = ancho útil de A4 (182 mm ≈ 688 px), para que los hilos se dibujen como saldrán impresos
  const p = await tab(chrome.ws, { width: 720, height: 1000 });
  await p.S('Emulation.setEmulatedMedia', { media: 'print' });
  await p.go(base + '/tools/hitz-pdf/' + which + '.html', 500);
  let st = null;
  for (let i = 0; i < 600; i++) { st = await p.ev('JSON.stringify(window.__PDF || null)'); st = st && JSON.parse(st); if (st && st.ready) break; await sleep(250); }
  if (!st || !st.ready) throw new Error('la página no ha terminado');
  if (st.error) throw new Error(st.error);
  if (p.errs.length) console.warn('Avisos de la página:\n  ' + p.errs.slice(0, 10).join('\n  '));
  await sleep(500);
  const r = await p.S('Page.printToPDF', {
    paperWidth: 8.27, paperHeight: 11.69, preferCSSPageSize: true, printBackground: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font:8px Helvetica,Arial,sans-serif;color:#6E756C;padding:0 14mm;display:flex;justify-content:space-between"><span>Hitz-motorra · Aditzak</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    generateDocumentOutline: true, generateTaggedPDF: true, transferMode: 'ReturnAsBase64'
  });
  if (!r.result) throw new Error('printToPDF: ' + JSON.stringify(r.error));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(r.result.data, 'base64'));
  console.log(JSON.stringify(st.info), '→', out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
  await p.close();
} finally { chrome.close(); server.close(); }
