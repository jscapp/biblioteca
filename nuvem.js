// Login e gravação na nuvem. O catálogo fica em usuarios/<você>/biblioteca.
{
const ent = document.querySelector('#entrada');
const ERROS = { 'auth/invalid-credential': 'E-mail ou senha errados.', 'auth/wrong-password': 'E-mail ou senha errados.', 'auth/user-not-found': 'E-mail ou senha errados.', 'auth/invalid-email': 'Confira o e-mail.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.', 'auth/network-request-failed': 'Sem internet. Conecte e tente de novo.' };
const LOGO = `<svg class="logo" viewBox="0 0 96 96" aria-hidden="true"><rect class="l0" width="96" height="96" rx="22"/><rect class="l1" x="19" y="31" width="12" height="39" rx="2"/><rect class="l2" x="33" y="22" width="11" height="48" rx="2"/><rect class="l1" x="46" y="35" width="10" height="35" rx="2"/><rect class="l2" x="66" y="29" width="11" height="42" rx="2" transform="rotate(-12 71 70)"/><path class="l0" d="M22 38h6v3h-6zM36 30h5v3h-5zM36 59h5v3h-5zM49 42h4v3h-4z"/><rect class="l2" x="15" y="71" width="66" height="5" rx="2.5"/></svg>`;
let instalar = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

function telaEntrar(auth, senha = false) {
  ent.innerHTML = `${LOGO}<h1>Minha biblioteca</h1>${senha ? '<p class="mut">Coloque seu e-mail para receber o link de uma senha nova.</p>' : ''}<form><label>E-mail<input name="email" type="email" autocomplete="username" required></label>${senha ? '' : '<label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>'}<p class="erro" role="alert"></p><button class="b p larg">${senha ? 'Receber link' : 'Entrar'}</button></form><button type="button" class="link">${senha ? 'Voltar para entrar' : 'Esqueci a senha'}</button>`;
  ent.querySelector('.link').onclick = () => telaEntrar(auth, !senha);
  const f = ent.querySelector('form'), er = f.querySelector('.erro'), bt = f.querySelector('button');
  f.onsubmit = async e => {
    e.preventDefault(); er.textContent = ''; bt.disabled = true;
    try { if (senha) { await auth.sendPasswordResetEmail(f.email.value.trim()); er.textContent = 'Se este e-mail tiver conta, o link chega em instantes. Olhe também o spam.'; } else await auth.signInWithEmailAndPassword(f.email.value.trim(), f.senha.value); }
    catch (x) { er.textContent = ERROS[x.code] || 'Não deu para entrar. Tente de novo.'; }
    bt.disabled = false;
  };
}
function abrirApp(auth, fs, user) {
  const cx = fs.collection('usuarios').doc(user.uid).collection('biblioteca'), apaga = firebase.firestore.FieldValue.delete();
  // sem internet, a gravação fica guardada no aparelho e sobe depois
  const espera = p => { let e; p.catch(x => { e = x; }); return Promise.race([p, new Promise((ok, no) => setTimeout(() => e ? no(e) : ok(), navigator.onLine ? 6000 : 300))]); };
  const T = 200000; let qtd = {};
  window.Nuvem = {
    email: user.email, apaga,
    ouvir(ok, erro) { let pronto = false; const demora = setTimeout(() => erro({ code: 'demora' }), 12000);
      // Com o catálogo vazio, a confirmação da nuvem só chega como mudança de metadados.
      cx.onSnapshot({ includeMetadataChanges: true }, s => {
      if (pronto && !s.docChanges().length) return;
      if (!pronto && !s.docs.length && s.metadata.fromCache && navigator.onLine) return;
      pronto = true; clearTimeout(demora);
      const d = Object.fromEntries(s.docs.map(x => [x.id, x.data()])), r = { ajustes: d.ajustes || {}, ligacoes: d.ligacoes || {}, perfil: d.perfil || {} };
      for (const n of ['catalogo', 'libib']) { const p = Object.keys(d).filter(k => k.startsWith(n + '-')).map(k => d[k]).sort((a, b) => a.i - b.i); qtd[n] = p.length; if (p.length && p.length === p[0].n) { try { r[n] = JSON.parse(p.map(x => x.j).join('')); r[n + 'Em'] = p[0].em; } catch {} } }
      ok(r);
    }, e => { clearTimeout(demora); erro(e); }); },
    // Um documento guarda até 1 MB, por isso a lista vai em pedaços, todos gravados juntos.
    guardar(nome, obj) { const j = JSON.stringify(obj), n = Math.ceil(j.length / T), b = fs.batch(), em = new Date().toISOString(); for (let i = 0; i < n; i++) b.set(cx.doc(`${nome}-${i}`), { i, n, em, j: j.slice(i * T, i * T + T) }); for (let i = n; i < (qtd[nome] || 0); i++) b.delete(cx.doc(`${nome}-${i}`)); return espera(b.commit()); },
    mesclar: (doc, d) => espera(cx.doc(doc).set(d, { merge: true })),
    sair: async () => { await auth.signOut(); location.reload(); },
    podeInstalar: () => !!instalar, instalar: async () => { const i = instalar; instalar = null; await i?.prompt(); },
  };
  document.body.classList.remove('fora'); ent.remove();
  const s = document.createElement('script'); s.src = 'app.js?v=7'; document.body.append(s);
}
firebase.initializeApp(window.CONFIG);
const auth = firebase.auth(), fs = firebase.firestore(); auth.languageCode = 'pt-BR'; let aberto = false;
fs.enablePersistence({ synchronizeTabs: true }).catch(() => {}).then(() => auth.onAuthStateChanged(u => { if (u && !aberto) { aberto = true; abrirApp(auth, fs, u); } else if (!u && aberto) location.reload(); else if (!u) telaEntrar(auth); }));
}
