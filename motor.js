// Leitura da planilha e do CSV da Libib, e junção das duas listas. Não mexe na tela.
(function (raiz) {
const limpo = s => String(s ?? '').normalize('NFC').replace(/c\u0326/g, 'ç').replace(/C\u0326/g, 'Ç').replace(/\s+/g, ' ').trim();
const norm = s => limpo(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const chave = (t, a) => norm(t) + '|' + norm(a);

/* ---------- planilha .xlsx (é um zip com XML dentro) ---------- */
async function abrirZip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), txt = new TextDecoder(), arq = {};
  let f = u.length - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) throw new Error('Este arquivo não é uma planilha .xlsx.');
  let p = v.getUint32(f + 16, true);
  for (let i = v.getUint16(f + 10, true); i--;) {
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), loc = v.getUint32(p + 42, true);
    arq[txt.decode(u.subarray(p + 46, p + 46 + n))] = { metodo, tam, loc };
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async nome => {
    const a = arq[nome]; if (!a) return null;
    const ini = a.loc + 30 + v.getUint16(a.loc + 26, true) + v.getUint16(a.loc + 28, true), d = u.subarray(ini, ini + a.tam);
    const xml = a.metodo ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : txt.decode(d);
    return new DOMParser().parseFromString(xml, 'application/xml');
  };
}
const col = r => [...r.match(/^[A-Z]+/)[0]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0), lin = r => +r.match(/\d+/)[0];
const tags = (n, t) => [...n.getElementsByTagNameNS('*', t)];
const textoDe = n => tags(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

async function lerPlanilha(buf) {
  const abrir = await abrirZip(buf), wb = await abrir('xl/workbook.xml'), rels = await abrir('xl/_rels/workbook.xml.rels');
  if (!wb || !rels) throw new Error('Este arquivo não é uma planilha .xlsx.');
  const ss = await abrir('xl/sharedStrings.xml'), textos = ss ? tags(ss, 'si').map(textoDe) : [];
  const alvo = Object.fromEntries(tags(rels, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/')]));
  const abas = [];
  for (const s of tags(wb, 'sheet')) {
    const id = [...s.attributes].find(a => a.localName === 'id' && a.prefix)?.value, x = await abrir(alvo[id]); if (!x) continue;
    const cel = tags(x, 'c').map(c => { const t = c.getAttribute('t'), w = tags(c, 'v')[0]?.textContent; return { r: c.getAttribute('r'), v: t === 's' ? textos[+w] : t === 'inlineStr' ? textoDe(c) : w }; }).filter(c => c.r && c.v != null && c.v !== '');
    abas.push({ cel, mesc: tags(x, 'mergeCell').map(m => m.getAttribute('ref').split(':')) });
  }
  return { livros: acharLivros(abas), mapa: acharMapa(abas) };
}
function acharLivros(abas) {
  for (const { cel } of abas) {
    const linhas = new Map(); for (const c of cel) { const l = lin(c.r); if (!linhas.has(l)) linhas.set(l, {}); linhas.get(l)[col(c.r)] = c.v; }
    for (const [l, cab] of [...linhas].sort((a, b) => a[0] - b[0]).slice(0, 10)) {
      const q = re => +Object.keys(cab).find(k => re.test(norm(cab[k]))) || 0, C = q(/^cod/), T = q(/titulo/), A = q(/autor/), G = q(/categoria/);
      if (!C || !T) continue;
      return [...linhas].filter(([n, r]) => n > l && r[T] && r[C]).map(([, r]) => [/^\d+(\.0+)?$/.test(r[C]) ? parseInt(r[C]) : limpo(r[C]), limpo(r[T]), limpo(r[A]), limpo(r[G]) || 'Sem categoria']);
    }
  }
  throw new Error('Não achei as colunas CÓD e TÍTULO DA OBRA nesta planilha.');
}
// O mapa são as faixas de códigos ("1 - 30") desenhadas em blocos, um bloco por estante.
function acharMapa(abas) {
  const faixa = /^\s*(\d+)\s*[-–]\s*(\d+)\s*$/;
  const aba = abas.map(a => [a, a.cel.filter(c => faixa.test(c.v)).length]).sort((a, b) => b[1] - a[1])[0];
  if (!aba || !aba[1]) return [];
  const { cel, mesc } = aba[0], rs = cel.filter(c => faixa.test(c.v)), L = [...new Set(rs.map(c => lin(c.r)))].sort((a, b) => a - b), c0 = Math.min(...rs.map(c => col(c.r)));
  const val = Object.fromEntries(cel.map(c => [c.r, c.v])), nichos = new Map();
  for (const [a, b] of mesc) if (L.includes(lin(a)) && col(a) >= c0) nichos.set(a, [col(a), col(b)]);
  for (const c of cel) if (L.includes(lin(c.r)) && col(c.r) >= c0 && !nichos.has(c.r)) nichos.set(c.r, [col(c.r), col(c.r)]);
  const usadas = new Set([...nichos.values()].flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)));
  const blocos = []; for (const c of [...usadas].sort((a, b) => a - b)) { const u = blocos.at(-1); if (u && c === u[1] + 1) u[1] = c; else blocos.push([c, c]); }
  return blocos.map(([a, b]) => L.map(l => [...nichos].filter(([r, [x]]) => lin(r) === l && x >= a && x <= b).sort((p, q) => p[1][0] - q[1][0]).map(([r]) => { const m = faixa.exec(val[r] || ''); return m ? { de: +m[1], ate: +m[2] } : { rot: limpo(val[r]) }; })));
}

/* ---------- CSV da Libib ---------- */
function lerCSV(txt) {
  txt = txt.replace(/^\uFEFF/, ''); const L = []; let l = [], c = '', q = false;
  const pr = txt.slice(0, txt.search(/\r|\n|$/)), sep = pr.split(';').length > pr.split(',').length ? ';' : ',';
  for (let i = 0; i < txt.length; i++) { const x = txt[i];
    if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"') q = true; else if (x === sep) { l.push(c); c = ''; }
    else if (x === '\n' || x === '\r') { if (x === '\r' && txt[i + 1] === '\n') i++; l.push(c); L.push(l); l = []; c = ''; } else c += x; }
  if (c || l.length) { l.push(c); L.push(l); }
  return L.filter(r => r.some(Boolean));
}
function valor(s) {
  s = String(s ?? '').replace(/[^\d.,-]/g, ''); if (!/\d/.test(s)) return null;
  const v = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (v > p) s = s.replace(/\./g, '').replace(',', '.'); else if (v >= 0) s = s.replace(/,/g, ''); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s); return isFinite(n) && n >= 0 ? n : null;
}
const ST = { 'completed': 'lido', 'in progress': 'lendo', 'not begun': 'nao', 'not started': 'nao', 'abandoned': 'aband' };
function lerLibib(txt) {
  const [cab, ...R] = lerCSV(txt); if (!cab) throw new Error('O arquivo está vazio.');
  const H = cab.map(h => norm(h).replace(/ /g, '_')), at = (...n) => { for (const x of n) if (H.includes(x)) return H.indexOf(x); return -1; };
  const I = { t: at('title', 'titulo'), a: at('creators', 'authors', 'author'), fn: at('first_name'), ln: at('last_name'), i: at('ean_isbn13', 'isbn13'), v: at('price'), e: at('copies'), n: at('rating'), c: at('review'), s: at('status'), b: at('began', 'began_date'), f: at('completed', 'completed_date'), p: at('length', 'length_of', 'pages') };
  if (I.t < 0) throw new Error('Este CSV não tem a coluna de título da Libib.');
  const g = (r, k) => I[k] < 0 ? '' : limpo(r[I[k]]), dt = s => /^\d{4}-\d{2}-\d{2}/.test(s) && !s.startsWith('0000') ? s.slice(0, 10) : '';
  return R.filter(r => g(r, 't')).map(r => { const x = { t: g(r, 't'), a: g(r, 'a') || limpo(g(r, 'fn') + ' ' + g(r, 'ln')), i: g(r, 'i'), v: valor(g(r, 'v')), e: Math.max(1, parseInt(g(r, 'e')) || 1), n: parseFloat(g(r, 'n')) || 0, c: g(r, 'c'), s: ST[norm(g(r, 's'))] || '', b: dt(g(r, 'b')), f: dt(g(r, 'f')), p: parseInt(g(r, 'p')) || 0 };
    for (const k in x) if (!x[k] && !(k === 'v' && x[k] === 0)) delete x[k]; return x; });
}

/* ---------- junção ---------- */
const VAZIAS = new Set('de da do das dos e a o as os em um uma na no para com the of and'.split(' '));
const pal = s => new Set(norm(s).split(' ').filter(x => x && !VAZIAS.has(x)));
const nums = s => (norm(s).match(/\b(\d+|i{1,3}|iv|vi{0,3}|ix|x)\b/g) || []).join();
const parte = s => limpo(s).split(/[:|(]|\s[-–—]\s/).map(norm);
const pre = (t, a) => ({ n: norm(t), pt: parte(t), w: pal(t), k: nums(t), a: new Set([...pal(a)].filter(x => x.length > 2)) });
function nota(l, o) {
  const au = !l.a.size || !o.a.size || [...l.a].some(x => o.a.has(x));
  if (l.n === o.n) return au ? 1 : l.w.size > 2 ? .8 : 0;
  if (!au || l.k !== o.k) return 0;
  const sub = x => x.pt.filter(Boolean).length > 1;
  if (l.pt[0] && l.pt[0] === o.pt[0] && sub(l) !== sub(o)) return .9;
  const c = [...l.w].filter(x => o.w.has(x)).length, j = c / (l.w.size + o.w.size - c);
  return c > 1 && j >= .7 ? j * .85 : 0;
}
const obrasDe = livros => { const m = new Map(); for (const [cod, t, a, g] of livros) { const id = chave(t, a); if (!m.has(id)) m.set(id, { id, t, a, g, cods: [], reg: [] }); m.get(id).cods.push(cod); } return [...m.values()]; };

function juntar(cat, libib, ajustes = {}, lig = {}) {
  const obras = obrasDe(cat.livros), porId = new Map(obras.map(o => [o.id, o])), P = obras.map(o => pre(o.t, o.a)), soltos = [];
  for (const x of libib || []) {
    const k = chave(x.t, x.a);
    if (lig[k] === '-') continue;
    if (porId.has(lig[k])) { porId.get(lig[k]).reg.push(x); continue; }
    const l = pre(x.t, x.a); let m = 0, quem = [];
    P.forEach((p, i) => { const s = nota(l, p); if (s > m) { m = s; quem = [i]; } else if (s && s === m) quem.push(i); });
    if (quem.length === 1) obras[quem[0]].reg.push(x); else soltos.push({ ...x, k });
  }
  const pos = new Map();
  (cat.mapa || []).forEach((e, i) => e.forEach((p, j) => p.forEach((n, z) => { if (n.de) for (let c = n.de; c <= n.ate; c++) pos.set(c, { e: i, p: j, n: z }); })));
  for (const o of obras) {
    const R = o.reg, ord = ['lendo', 'lido', 'aband', 'nao'], pri = k => R.map(r => r[k]).find(x => x != null && x !== ''), cv = R.filter(r => r.v != null), ce = cv.reduce((s, r) => s + (r.e || 1), 0);
    const base = { st: ord.find(s => R.some(r => r.s === s)) || '', val: cv.length ? Math.round(cv.reduce((s, r) => s + r.v * (r.e || 1), 0) / ce * 100) / 100 : null, tot: pri('p') || 0, nota: pri('n') || 0, com: pri('c') || '', pag: 0 };
    o.base = base; o.ini = pri('b') || ''; o.fim = pri('f') || '';
    // Um ajuste feito no app vale enquanto a Libib não trouxer um dado novo para o mesmo campo.
    const aj = ajustes[o.id] || {}; o.mex = [];
    for (const k in base) { const a = aj[k], vale = a && a.b === base[k]; o[k] = vale ? a.v : base[k]; if (vale) o.mex.push(k); }
    o.ex = Math.max(o.cods.length, R.reduce((s, r) => s + (r.e || 1), 0));
    o.total = o.val == null ? null : Math.round(o.val * o.ex * 100) / 100;
    o.prog = o.st === 'lido' ? 100 : o.st === 'nao' ? 0 : o.tot && o.pag ? Math.min(100, Math.round(o.pag / o.tot * 100)) : null;
    o.pos = o.cods.map(c => pos.get(c) || null);
    o.busca = norm(o.t + ' ' + o.a + ' ' + o.g);
  }
  return { obras, soltos };
}
function buscar(obras, q) {
  q = q.trim(); if (!q) return obras;
  if (/^#?\d+$/.test(q)) { const n = +q.replace('#', ''), a = obras.filter(o => o.cods.includes(n)); return [...a, ...obras.filter(o => !a.includes(o) && o.busca.split(' ').includes(String(n)))]; }
  const w = norm(q).split(' ').filter(Boolean), f = norm(q);
  if (!w.length) return [];
  return obras.filter(o => w.every(x => o.busca.includes(x))).map(o => { const t = norm(o.t); return [t.startsWith(f) ? 0 : t.includes(f) ? 1 : 2, o]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const soma = L => ({ obras: L.length, ex: L.reduce((s, o) => s + o.ex, 0), valor: Math.round(L.reduce((s, o) => s + (o.total || 0), 0) * 100) / 100, comValor: L.filter(o => o.total != null).length, lidas: L.filter(o => o.st === 'lido').length });
raiz.Motor = { lerPlanilha, lerLibib, juntar, buscar, soma, valor, norm };
})(typeof window === 'undefined' ? globalThis : window);
