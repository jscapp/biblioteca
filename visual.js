// Cores do aplicativo. A escolha fica na nuvem e uma cópia fica no aparelho, para já abrir com a cor certa.
(function () {
// Endereço antigo leva para o novo.
if (/(^|\.)poupalume\.com\.br$|^jscapp\.github\.io$/.test(location.hostname)) return location.replace('https://acervo-jsc.pages.dev/' + location.hash);
const LS = 'biblioteca-visual', PAD = { base: '#123c34', luz: '#f2b632', modo: 'auto' };
const TEMAS = [['Verde', '#123c34', '#f2b632'], ['Azul', '#173a6b', '#ffb454'], ['Petróleo', '#0c4253', '#ffd166'], ['Vinho', '#5c1a2b', '#f0bf7a'], ['Violeta', '#3a2868', '#ff9f7a'], ['Café', '#4a2f1c', '#7fd1c7'], ['Grafite', '#333333', '#8ec5ff']];
const hex = s => /^#[0-9a-f]{6}$/i.test(s);
function oklch(h) {
  const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
// Da cor principal usamos o tom; do destaque, também limitamos o brilho. Assim o texto continua legível em qualquer escolha.
function aplicar(v, guarda = true) {
  v = { ...PAD, ...v }; if (!hex(v.base)) v.base = PAD.base; if (!hex(v.luz)) v.luz = PAD.luz;
  const e = document.documentElement, [, c, h] = oklch(v.base), [L, lc, lh] = oklch(v.luz), k = Math.min(c / .048, 2);
  e.style.setProperty('--h', h.toFixed(1)); e.style.setProperty('--k', k.toFixed(2)); e.style.setProperty('--kt', Math.min(k, 1.4).toFixed(2));
  e.style.setProperty('--luz', L >= .74 && L <= .92 ? v.luz : `oklch(${Math.min(.92, Math.max(.76, L)).toFixed(3)} ${Math.min(lc, .16).toFixed(3)} ${lh.toFixed(1)})`);
  if (v.modo === 'claro' || v.modo === 'escuro') e.dataset.theme = v.modo; else delete e.dataset.theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', `oklch(0.324 ${(.048 * k).toFixed(3)} ${h.toFixed(1)})`);
  if (guarda) try { localStorage.setItem(LS, JSON.stringify(v)); } catch {}
  return v;
}
let ini; try { ini = JSON.parse(localStorage.getItem(LS)); } catch {}
window.Visual = { TEMAS, PAD, aplicar }; aplicar(ini || {}, false);
})();
