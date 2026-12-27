{
const $ = s => document.querySelector(s), main = $('#main'), dlg = $('#dlg'), M = window.Motor, N = window.Nuvem;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rs = v => v == null ? '–' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), num = v => v.toLocaleString('pt-BR'), pl = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;
const dia = s => s ? new Date(s.length > 10 ? s : s + 'T12:00').toLocaleDateString('pt-BR') : '';
const ST = { lido: 'Lido', lendo: 'Em andamento', nao: 'Não iniciado', aband: 'Abandonado', '': 'Sem status' }, SO = ['lido', 'lendo', 'nao', 'aband', ''];
const ABAS = { acervo: 'Acervo', panorama: 'Panorama', dados: 'Atualizar' };
let D = null, obras = [], soltos = [], f = { q: '', st: '*', g: '', ord: 'cod', nicho: null }, max = 60, porCod = new Map(), tempo;
const avisa = t => { $('#aviso').textContent = t; clearTimeout(tempo); tempo = setTimeout(() => $('#aviso').textContent = '', 5000); };
const aba = () => ABAS[location.hash.slice(1)] ? location.hash.slice(1) : 'acervo';
const pontoSt = o => `<span class="pt ${o.st || 'sem'}">${ST[o.st]}${o.st === 'lendo' && o.prog != null ? ` ${o.prog}%` : ''}</span>`;
const codTxt = o => o.cods.join(', '), alt = c => 60 + Math.floor(Math.abs(Math.sin(c * 12.9898) * 43758.5453) % 1 * 33);

function movel(sel, clicavel) {
  const mapa = D.catalogo.mapa || []; if (!mapa.length) return '';
  const on = sel && new Set(sel.flatMap(o => o.cods));
  return `<div class="movel ${on ? 'acesa' : ''}" style="--n:${mapa.length}">${mapa.map((e, i) => `<div class="est"><h3>Estante ${i + 1}</h3>${e.map((p, j) => `<div class="prat">${p.map((n, z) => {
    let tem = false, h = '';
    if (n.de) for (let c = n.de; c <= n.ate; c++) { const o = porCod.get(c); if (!o) continue; const x = on?.has(c); tem ||= x; h += `<i class="${x ? 'on' : o.st}" style="--a:${alt(c)}%"></i>`; }
    else h = `<span>${esc(n.rot)}</span>`;
    return clicavel && n.de ? `<button class="nic ${tem ? 'on' : ''}" data-nicho="${i},${j},${z}" aria-label="Estante ${i + 1}, prateleira ${j + 1}, nicho ${z + 1}, códigos ${n.de} a ${n.ate}">${h}</button>` : `<div class="nic ${tem ? 'on' : ''}">${h}</div>`;
  }).join('')}</div>`).join('')}</div>`).join('')}</div>`;
}
const lugar = p => p ? `Estante ${p.e + 1}, prateleira ${p.p + 1}, nicho ${p.n + 1}` : '';

function filtradas() {
  let L = M.buscar(obras, f.q);
  if (f.st !== '*') L = L.filter(o => o.st === f.st);
  if (f.g) L = L.filter(o => o.g === f.g);
  if (f.nicho) L = L.filter(o => o.pos.some(p => p && [p.e, p.p, p.n].join() === f.nicho));
  const c = (a, b) => a.cods[0] < b.cods[0] ? -1 : 1;
  if (f.ord === 'cod' && !f.q) L = [...L].sort(c); else if (f.ord === 'tit') L = [...L].sort((a, b) => a.t.localeCompare(b.t, 'pt')); else if (f.ord === 'val') L = [...L].sort((a, b) => (b.total ?? -1) - (a.total ?? -1) || c(a, b)); else if (f.ord === 'nota') L = [...L].sort((a, b) => b.nota - a.nota || c(a, b));
  return L;
}
const opc = (v, t, a) => `<option value="${esc(v)}" ${v === a ? 'selected' : ''}>${esc(t)}</option>`;
const cats = () => [...new Set(obras.map(o => o.g))].sort((a, b) => a.localeCompare(b, 'pt'));

function telaAcervo() {
  main.innerHTML = `<div class="faixa"><div class="dentro"><input id="q" type="search" placeholder="Título, autor ou código" aria-label="Buscar por título, autor ou código" autocomplete="off" value="${esc(f.q)}"><div id="movel"></div><div class="leg" id="leg"></div></div></div>
  <div class="corpo"><div class="dentro"><div class="filtros"><label>Categoria<select id="fg">${opc('', 'Todas', f.g)}${cats().map(g => opc(g, g, f.g)).join('')}</select></label><label>Status<select id="fs">${opc('*', 'Todos', f.st)}${SO.map(s => opc(s, ST[s], f.st)).join('')}</select></label><label>Ordem<select id="fo">${[['cod', 'Código'], ['tit', 'Título'], ['val', 'Maior valor'], ['nota', 'Melhor avaliação']].map(x => opc(...x, f.ord)).join('')}</select></label></div><p id="res" aria-live="polite"></p><div class="lista" id="lista"></div><button class="b larg" id="mais" hidden>Mostrar mais</button></div></div>`;
  $('#q').oninput = e => { f.q = e.target.value; max = 60; lista(); };
  $('#fg').onchange = e => { f.g = e.target.value; max = 60; lista(); }; $('#fs').onchange = e => { f.st = e.target.value; max = 60; lista(); }; $('#fo').onchange = e => { f.ord = e.target.value; lista(); };
  $('#mais').onclick = () => { max += 120; lista(); };
  lista();
}
function lista() {
  main.classList.toggle('busca', !!f.q.trim());
  const L = filtradas(), s = M.soma(L), at = f.q.trim() || f.st !== '*' || f.g || f.nicho;
  $('#movel').innerHTML = movel(at ? L : null, true);
  const vis = SO.slice(0, 4).filter(x => obras.some(o => o.st === x));
  $('#leg').innerHTML = !D.catalogo.mapa?.length ? '' : at ? '<span style="--c:var(--luz)">Onde estão os livros encontrados</span>' : `Cada risco é um exemplar. ${vis.map(x => `<span class="${x}">${ST[x]}</span>`).join('')}`;
  const [e, p, n] = (f.nicho || '').split(',').map(Number);
  $('#res').innerHTML = `<b>${pl(s.obras, 'obra', 'obras')}</b>, ${pl(s.ex, 'exemplar', 'exemplares')}${s.comValor ? `, ${rs(s.valor)}` : ''}${f.nicho ? ` em ${lugar({ e, p, n }).toLowerCase()}` : ''}${at ? ' <button class="link" id="limpa">Limpar filtros</button>' : ''}`;
  if ($('#limpa')) $('#limpa').onclick = () => { f = { ...f, q: '', st: '*', g: '', nicho: null }; telaAcervo(); };
  $('#lista').innerHTML = L.slice(0, max).map(o => `<button class="obra" data-obra="${esc(o.id)}"><span class="etq">${o.cods.map(esc).join('<br>')}</span><span><b>${esc(o.t)}</b><span class="mut">${esc(o.a)}</span><span class="mut">${esc(o.g)}</span></span><span class="s">${pontoSt(o)}${o.st === 'lendo' && o.prog != null ? `<span class="bar lendo" style="display:block"><i style="width:${o.prog}%"></i></span>` : ''}</span><span class="dir"><span>${o.total == null ? '<span class="mut">Sem valor</span>' : rs(o.total)}</span><span class="mut">${pl(o.ex, 'exemplar', 'exemplares')}</span></span></button>`).join('') || '<p class="vazio">Nenhuma obra encontrada. Tente só uma palavra do título ou limpe os filtros.</p>';
  $('#mais').hidden = L.length <= max;
}

function telaPanorama() {
  const s = M.soma(obras), G = cats().map(g => ({ g, ...M.soma(obras.filter(o => o.g === g)) })).sort((a, b) => b.obras - a.obras), mx = Math.max(...G.map(g => g.obras)), S = SO.map(k => [k, obras.filter(o => o.st === k).length]).filter(x => x[1]), T = obras.filter(o => o.total > 0).sort((a, b) => b.total - a.total).slice(0, 10);
  main.innerHTML = `<div class="faixa"><div class="dentro"><dl class="nums"><div><dt>Obras</dt><dd>${num(s.obras)}</dd></div><div><dt>Exemplares</dt><dd>${num(s.ex)}</dd></div><div><dt>Lidas</dt><dd>${num(s.lidas)}</dd></div><div><dt>Valor total</dt><dd>${s.comValor ? rs(s.valor) : '–'}<small>${s.comValor ? `${num(s.comValor)} de ${num(s.obras)} obras com valor` : 'Importe o CSV da Libib para somar'}</small></dd></div></dl></div></div>
  <div class="corpo"><div class="dentro"><section class="cx"><h2>Leitura</h2><div class="seg">${S.map(([k, n]) => `<i class="${k || 'sem'}" style="flex:${n}" title="${ST[k]}: ${num(n)}"></i>`).join('')}</div><div class="legs">${S.map(([k, n]) => `<button data-st="${k}"><span class="pt ${k || 'sem'}">${ST[k]}</span> <b>${num(n)}</b> <span class="mut">${(n / s.obras * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span></button>`).join('')}</div></section>
  <section class="cx"><h2>Categorias</h2><div class="rol"><table class="cat"><thead><tr><th>Categoria</th><th class="bc"></th><th>Obras</th><th>Exemplares</th><th class="li">Lidas</th><th>Valor</th></tr></thead><tbody>${G.map(g => `<tr><td><button class="link" data-cat="${esc(g.g)}">${esc(g.g)}</button></td><td class="bc"><div class="bar"><i style="width:${g.obras / mx * 100}%"></i></div></td><td>${num(g.obras)}</td><td>${num(g.ex)}</td><td class="li">${num(g.lidas)}</td><td>${g.comValor ? rs(g.valor) : '–'}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="bc"></td><td>${num(s.obras)}</td><td>${num(s.ex)}</td><td class="li">${num(s.lidas)}</td><td>${s.comValor ? rs(s.valor) : '–'}</td></tr></tfoot></table></div></section>
  ${T.length ? `<section class="cx"><h2>Maiores valores</h2><table><tbody>${T.map(o => `<tr><td><button class="link" data-obra="${esc(o.id)}">${esc(o.t)}</button></td><td>${rs(o.total)}</td></tr>`).join('')}</tbody></table><button class="link" id="porval">Ver todas por valor</button></section>` : ''}</div></div>`;
  const ir = x => { f = { ...f, q: '', st: '*', g: '', nicho: null, ...x }; max = 60; location.hash = 'acervo'; };
  main.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => ir({ g: b.dataset.cat })); main.querySelectorAll('[data-st]').forEach(b => b.onclick = () => ir({ st: b.dataset.st }));
  if ($('#porval')) $('#porval').onclick = () => ir({ ord: 'val' });
}

const arq = (id, t, tipos, varios) => `<span class="b p arq">${t}<input type="file" id="${id}" aria-label="${t}" accept="${tipos}" ${varios ? 'multiple' : ''}></span>`;
function telaDados() {
  const tem = !!D.catalogo, lib = D.libib || [];
  main.innerHTML = `<div class="corpo"><div class="dentro">${tem ? '' : '<h1>Comece pela sua planilha</h1>'}<div class="duas"><section class="cx"><h2>Planilha do Excel</h2><p>Traz os códigos, títulos, autores, categorias e o mapa das estantes.</p><p class="mut peq">${tem ? `Última importação em ${dia(D.catalogoEm)}, com ${pl(D.catalogo.livros.length, 'código', 'códigos')}.` : 'Nenhuma planilha importada.'}</p><p>${arq('xls', tem ? 'Trocar planilha' : 'Escolher planilha', '.xlsx')}</p></section>
  <section class="cx"><h2>Libib</h2><p>Traz status, datas, avaliação, valor e exemplares. Na Libib, abra as configurações das bibliotecas (Libraries) e use “Export library (.csv)”.</p><p>Se tiver mais de uma biblioteca, selecione todos os arquivos juntos: cada importação substitui a anterior.</p><p class="mut peq">${D.libib ? `Última importação em ${dia(D.libibEm)}, com ${pl(lib.length, 'registro', 'registros')}.` : 'Nenhum CSV importado.'}</p><p>${arq('csv', 'Escolher CSV', '.csv,text/csv', true)}</p></section></div>
  ${tem && soltos.length ? `<section class="cx"><h2>${pl(soltos.length, 'registro da Libib sem código', 'registros da Libib sem código')}</h2><p class="mut">Não achei estes títulos na planilha com segurança. Eles ficam fora das somas até você ligar cada um a uma obra.</p>${soltos.slice(0, 100).map((x, i) => `<div class="solto"><div><b>${esc(x.t)}</b><br><span class="mut peq">${esc(x.a)}</span></div><button class="b" data-lig="${i}">Ligar</button></div>`).join('')}${soltos.length > 100 ? `<p class="mut">E mais ${num(soltos.length - 100)}, que aparecem conforme você resolve estes.</p>` : ''}</section>` : ''}
  <section class="cx"><h2>Aplicativo</h2><p>Você entrou como ${esc(N.email)}. O catálogo é privado e aparece em qualquer aparelho com o mesmo login.</p><p class="mut">Para instalar no iPhone, toque em Compartilhar e em “Adicionar à Tela de Início”. No Android, use o menu do Chrome.</p><p class="acoes">${N.podeInstalar() ? '<button class="b p" id="inst">Instalar</button>' : ''}${tem ? '<button class="b" id="exp">Baixar catálogo completo (.csv)</button>' : ''}<button class="b" id="sair">Sair</button></p></section></div></div>`;
  const trata = (id, fn) => $(id).onchange = async e => { const fs = [...e.target.files]; if (!fs.length) return; avisa('Lendo o arquivo…'); try { await fn(fs); } catch (x) { avisa(x.code ? 'Não deu para gravar na nuvem. Tente de novo.' : x.message || 'Não deu para ler o arquivo.'); } e.target.value = ''; };
  trata('#xls', async ([a]) => { const c = await M.lerPlanilha(await a.arrayBuffer()); if (!c.livros.length) throw new Error('A planilha não tem nenhum livro.'); await N.guardar('catalogo', c); avisa(`Planilha importada: ${pl(c.livros.length, 'código', 'códigos')}.`); });
  trata('#csv', async fs => { const L = (await Promise.all(fs.map(a => a.text()))).flatMap(M.lerLibib); if (!L.length) throw new Error('O CSV não tem nenhum item.'); await N.guardar('libib', L); avisa(`Libib importada: ${pl(L.length, 'registro', 'registros')}.`); });
  main.querySelectorAll('[data-lig]').forEach(b => b.onclick = () => ligar(soltos[b.dataset.lig]));
  $('#sair').onclick = N.sair; if ($('#inst')) $('#inst').onclick = N.instalar; if ($('#exp')) $('#exp').onclick = exportar;
}
function exportar() {
  const q = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }, n = v => v == null ? '' : String(v).replace('.', ',');
  const L = [['Códigos', 'Título', 'Autor', 'Categoria', 'Exemplares', 'Posição', 'Status', 'Progresso (%)', 'Início', 'Fim', 'Avaliação', 'Comentário', 'Valor por exemplar', 'Valor total'], ...obras.map(o => [codTxt(o), o.t, o.a, o.g, o.ex, [...new Set(o.pos.map(lugar))].filter(Boolean).join('; '), ST[o.st], o.prog, dia(o.ini), dia(o.fim), o.nota ? n(o.nota) : '', o.com, n(o.val), n(o.total)])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + L.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = 'minha-biblioteca.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const abre = h => { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; dlg.querySelector('.fecha').onclick = () => dlg.close(); };
function ligar(x) {
  abre(`<div class="fch"><button class="fecha" aria-label="Fechar">×</button><h2 id="dlgt">${esc(x.t)}</h2><p>${esc(x.a)}</p></div><div class="cf"><label>Buscar na planilha<input id="lq" type="search" value="${esc(x.t.split(/[:(|]/)[0].trim())}"></label><div id="lr"></div><button class="link" id="lx">Deixar este registro de fora</button></div>`);
  const grava = async v => { dlg.close(); try { await N.mesclar('ligacoes', { [x.k]: v }); avisa(v === '-' ? 'Registro deixado de fora.' : 'Registro ligado à obra.'); } catch { avisa('Não deu para gravar. Tente de novo.'); } };
  const mostra = () => { const L = $('#lq').value.trim() ? M.buscar(obras, $('#lq').value).slice(0, 20) : []; $('#lr').innerHTML = L.map((o, i) => `<div class="solto"><div><b>${esc(o.t)}</b><br><span class="mut peq">Código ${esc(codTxt(o))}, ${esc(o.a)}</span></div><button class="b" data-i="${i}">Ligar</button></div>`).join('') || '<p class="mut">Nenhuma obra com essas palavras.</p>'; $('#lr').querySelectorAll('[data-i]').forEach(b => b.onclick = () => grava(L[b.dataset.i].id)); };
  $('#lq').oninput = mostra; $('#lx').onclick = () => grava('-'); mostra();
}
function ficha(id) {
  const o = obras.find(x => x.id === id); if (!o) return;
  const ps = [...new Set(o.pos.map(lugar))].filter(Boolean), falta = o.cods.filter((c, i) => !o.pos[i]);
  abre(`<div class="fch"><button class="fecha" aria-label="Fechar">×</button><h2 id="dlgt">${esc(o.t)}</h2><p>${esc(o.a)}</p>${ps.length ? movel([o]) : ''}<p style="margin-top:12px">${ps.map(esc).join('<br>')}${falta.length && D.catalogo.mapa?.length ? `${ps.length ? '<br>' : ''}O código ${esc(falta.join(', '))} ainda não está no mapa da planilha.` : ''}</p></div>
  <div class="cf"><dl class="dados"><div><dt>${o.cods.length > 1 ? 'Códigos' : 'Código'}</dt><dd>${esc(codTxt(o))}</dd></div><div><dt>Exemplares</dt><dd>${num(o.ex)}</dd></div><div><dt>Categoria</dt><dd>${esc(o.g)}</dd></div><div><dt>Valor total</dt><dd>${rs(o.total)}</dd></div>${o.ini ? `<div><dt>Início</dt><dd>${dia(o.ini)}</dd></div>` : ''}${o.fim ? `<div><dt>Fim</dt><dd>${dia(o.fim)}</dd></div>` : ''}</dl>
  <form id="ff"><div class="g2"><label>Status<select name="st">${SO.map(s => opc(s, ST[s], o.st)).join('')}</select></label><label>Avaliação<select name="nota">${opc('0', 'Sem nota', String(o.nota))}${[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(n => opc(String(n), `${num(n)} de 5`, String(o.nota))).join('')}</select></label><label>Página atual<input name="pag" type="number" inputmode="numeric" min="0" value="${o.pag || ''}"></label><label>Total de páginas<input name="tot" type="number" inputmode="numeric" min="0" value="${o.tot || ''}"></label></div><label>Valor por exemplar (R$)<input name="val" inputmode="decimal" value="${o.val == null ? '' : o.val.toFixed(2).replace('.', ',')}"></label><label>Comentário<textarea name="com">${esc(o.com)}</textarea></label><p class="erro" role="alert"></p><div class="acoes"><button class="b p">Salvar</button>${o.mex.length ? '<button type="button" class="link" id="volta">Voltar aos dados da Libib</button>' : ''}</div><p class="mut peq" style="margin-top:12px">O que você salva aqui fica neste aplicativo e não altera a Libib.</p></form></div>`);
  const grava = async (d, t) => { dlg.close(); try { await N.mesclar('ajustes', { [o.id]: d }); avisa(t); } catch { avisa('Não deu para gravar. Tente de novo.'); } };
  $('#ff').onsubmit = e => {
    e.preventDefault(); const F = e.target, er = F.querySelector('.erro'), tv = F.val.value.trim(), v = tv ? M.valor(tv) : null;
    if (tv && v == null) { er.textContent = 'Escreva o valor assim: 39,90.'; return; }
    const w = { st: F.st.value, nota: +F.nota.value, pag: +F.pag.value || 0, tot: +F.tot.value || 0, val: v, com: F.com.value.trim() }, d = {};
    if (w.tot && w.pag > w.tot) { er.textContent = 'A página atual passou do total de páginas.'; return; }
    for (const k in w) if (w[k] !== o[k]) d[k] = w[k] === o.base[k] ? N.apaga : { v: w[k], b: o.base[k] };
    Object.keys(d).length ? grava(d, 'Obra salva.') : dlg.close();
  };
  if ($('#volta')) $('#volta').onclick = () => grava(Object.fromEntries(o.mex.map(k => [k, N.apaga])), 'Dados da Libib de volta.');
}

function desenha() {
  if (!D) return; const a = D.catalogo ? aba() : 'dados';
  $('#menu').innerHTML = D.catalogo ? Object.entries(ABAS).map(([k, t]) => `<a href="#${k}" ${k === a ? 'aria-current="page"' : ''}>${t}</a>`).join('') : '';
  main.classList.remove('busca');
  ({ acervo: telaAcervo, panorama: telaPanorama, dados: telaDados })[a]();
}
document.addEventListener('click', e => { const o = e.target.closest('[data-obra]'), n = e.target.closest('[data-nicho]'); if (o) ficha(o.dataset.obra); if (n) { f.nicho = f.nicho === n.dataset.nicho ? null : n.dataset.nicho; f.q = ''; f.g = ''; f.st = '*'; max = 60; telaAcervo(); } });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
addEventListener('hashchange', () => { desenha(); scrollTo(0, 0); });
N.ouvir(d => {
  D = d; obras = []; soltos = [];
  if (d.catalogo) { const r = M.juntar(d.catalogo, d.libib, d.ajustes, d.ligacoes); obras = r.obras; soltos = r.soltos; }
  porCod = new Map(obras.flatMap(o => o.cods.map(c => [c, o])));
  const foco = document.activeElement?.id === 'q', y = scrollY; desenha(); scrollTo(0, y);
  if (foco && $('#q')) { $('#q').focus(); $('#q').setSelectionRange(f.q.length, f.q.length); }
}, e => { main.innerHTML = `<p class="vazio">${e?.code === 'permission-denied' ? 'O banco de dados não liberou o acesso ao catálogo.' : 'Não deu para abrir o catálogo. Confira a internet e recarregue a página.'}<br><span class="peq">Código do erro: ${esc(e?.code || 'desconhecido')}</span></p>`; });
}
