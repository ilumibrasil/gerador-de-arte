/* Interface do Gerador de Artes. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem('ilumi-gerador-' + k)) ?? v; } catch { return v; } };
const gravar = (k, v) => { try { localStorage.setItem('ilumi-gerador-' + k, JSON.stringify(v)); return true; } catch { return false; } };
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };

const IMPACTO = 'A SOLUÇÃO CERTA PARA SEU NEGÓCIO';
const EDIT = ['chamada', 'impacto', 'desc', 'preco', 'extra', 'nome', 'sub'];
let rep = ler('rep', { nome: '', fone: '', email: '', regiao: '', insta: '' });
let S = { tpl: 'destaque', fmt: '1080x1350', c: '', foto: 0, qr: false, e: null, ...ler('estado', {}) };
let logo = null, foto = null, fotoErro = false, linha = '', exemplo = false, limite = 30;

const digitos = t => String(t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
const foneOk = () => /^\d{10,11}$/.test(digitos(rep.fone));
const produto = () => Banco.get(S.c);
const linkZap = p => `https://wa.me/55${digitos(rep.fone)}?text=${encodeURIComponent(`Olá! Vi o produto ${p.nome} (ref. ${p.c}) da ILUMI e quero um orçamento.`)}`;

const linkCurto = p => `https://wa.me/55${digitos(rep.fone)}?text=Cotar+ref.+${encodeURIComponent(p.c)}`;   // QR Code e legenda

function avisar(t) {
  const a = $('#aviso'); a.textContent = t;
  if (a.showPopover) { try { a.hidePopover(); } catch {} a.showPopover(); } else a.style.display = 'block';
  clearTimeout(avisar.t); avisar.t = setTimeout(() => a.hidePopover ? a.hidePopover() : (a.style.display = 'none'), 3500);
}
const scripts = {};
const carregarJs = src => scripts[src] ||= new Promise((ok, no) => {
  const s = el('script', { src, onload: ok, onerror: () => { delete scripts[src]; no(new Error('rede')); } }); document.head.append(s);
});

/* ---------- composição ---------- */
const textosPadrao = p => ({ chamada: p.chamadas[0], impacto: IMPACTO, desc: p.desc, preco: '', extra: '', nome: p.tit, sub: p.tec, dif: p.dif.filter(t => t + '.' !== p.chamadas[0] && !/^(cor|tamanho)\s*:/i.test(t)).slice(0, 3), specs: p.specs.slice(0, 3) });
function qrAtual(p) {
  if (!S.qr || !foneOk() || !window.qrcode) return null;
  const q = qrcode(0, 'L'); q.addData(linkCurto(p)); q.make(); return q;
}
const dadosArte = p => ({ p, e: S.e, rep, foto, fotoErro, logo, qr: qrAtual(p) });

let pedido = 0;
function pintar() { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(pintarJa); }
function pintarJa() {
  const p = produto(); if (!p) return; const d = dadosArte(p);
  desenharArte($('#previa'), S.tpl, S.fmt, d, 1080 * Math.min(1, .5 * Math.max(1, devicePixelRatio)));
  $('#previa').setAttribute('aria-label', `Prévia: ${TEMPLATES.find(t => t.id === S.tpl).nome}, ${S.e.nome}`);
  $$('#tpls button').forEach(b => desenharArte(b.querySelector('canvas'), b.dataset.id, '1080x1350', d, 460));
  const m = $('#mini canvas'); desenharArte(m, S.tpl, S.fmt, d, 160); resumir();
}
/* resumo do que está em uso, ao lado de cada grupo fechado */
function resumir() {
  const n = q => q ? q + (q > 1 ? ' escolhidos' : ' escolhido') : 'Nenhum escolhido', v = (id, t) => $('#v-' + id).textContent = t;
  v('chamada', S.e.chamada || 'Sem chamada'); v('impacto', S.e.impacto || 'Sem chamada'); v('dif', n(S.e.dif.length)); v('specs', n(S.e.specs.length).replace(/escolhido/, 'escolhida').replace('Nenhum ', 'Nenhuma '));
  v('preco', [S.e.preco, S.e.extra].filter(Boolean).join(', ') || 'Opcional. Só aparece se você preencher');
  v('contato', rep.nome && foneOk() ? rep.nome + (S.qr ? ', com QR Code' : ', sem QR Code') : 'Ainda não preenchido');
}
async function carregarFoto() {
  const p = produto(); if (!p) return; const u = p.fotos[S.foto] || p.fotos[0], c = p.c;
  foto = null; fotoErro = false; pintar();
  try { const f = await Banco.foto(u); if (S.c === c && (produto().fotos[S.foto] || produto().fotos[0]) === u) { foto = f; pintar(); } }
  catch { if (S.c === c) { fotoErro = true; pintar(); avisar('Não foi possível carregar a foto oficial. Verifique a internet.'); } }
}
const salvarEstado = () => { if (!exemplo) gravar('estado', S); };   // o produto de exemplo não vira escolha do representante

/* ---------- telas ---------- */
function montarFixos() {
  $('#tpls').append(...TEMPLATES.map(t => {
    const b = el('button', { onclick: () => { S.tpl = t.id; atualizar(); } }, el('canvas', { width: 460, height: 575 }), el('b', { textContent: t.nome }), el('small', { textContent: t.resumo }));
    b.dataset.id = t.id; return b;
  }));
  $('#fmts').append(...FORMATOS.map(f => {
    const b = el('button', { onclick: () => { S.fmt = f.id; atualizar(); } }, el('i', { style: `aspect-ratio:${f.w}/${f.h}` }), f.nome, el('small', { textContent: f.w + ' × ' + f.h })); b.dataset.id = f.id; b.title = f.uso; return b;
  }));
}
function atualizar() {
  $$('#tpls button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S.tpl));
  $$('#fmts button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S.fmt));
  const campos = TEMPLATES.find(t => t.id === S.tpl).campos;
  $$('[data-campo]').forEach(x => x.hidden = !campos.includes(x.dataset.campo));
  salvarEstado(); pintar();
}
function mostrarRep() {
  $('#falta').hidden = !!rep.nome && foneOk();
  $('#resumoRep').textContent = rep.nome && foneOk() ? [rep.nome, rep.fone, rep.email, rep.regiao, rep.insta && '@' + rep.insta.replace(/^@/, '')].filter(Boolean).join(' · ') : 'Ainda não preenchidos. São necessários para gerar a arte.';
}
function marcaveis(id, itens, chave, rotulo) {
  const caixa = $(id), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), limitar = () => caixa.querySelectorAll('input').forEach(i => i.disabled = !i.checked && S.e[chave].length >= 3);
  caixa.replaceChildren(...itens.map((t, n) => {
    const i = el('input', { type: 'checkbox', id: chave + n, checked: S.e[chave].some(x => igual(x, t)) });
    i.onchange = () => { S.e[chave] = i.checked ? [...S.e[chave], t] : S.e[chave].filter(x => !igual(x, t)); limitar(); salvarEstado(); pintar(); };
    return el('label', { className: 'op' }, i, el('span', { textContent: rotulo(t) }));
  }));
  if (!itens.length) caixa.append(el('p', { className: 'vazio', textContent: 'Este produto não tem esta informação no banco.' }));
  limitar();
}
function mostrarProduto() {
  const p = produto(); if (!p) return;
  EDIT.forEach(k => $('#' + k).value = S.e[k] ?? '');
  $('#nomeBanco').textContent = 'No banco: ' + p.nomeBanco;
  $('#sug').replaceChildren(...p.chamadas.slice(0, 4).filter(t => t !== S.e.chamada).map(t => el('button', { type: 'button', textContent: t, onclick: () => { S.e.chamada = t; mostrarProduto(); salvarEstado(); pintar(); } })));
  marcaveis('#dif', p.dif, 'dif', t => t); marcaveis('#specs', p.specs, 'specs', t => t.join(': '));
  $('#atual').replaceChildren(Banco.mini(p.fotos[0]), el('div', {}, el('b', { textContent: p.nome }), el('small', { textContent: exemplo ? 'Exemplo. Busque o seu produto.' : ['Ref. ' + p.c, p.tec].filter(Boolean).join(' · ') })), el('button', { className: 'btn g', textContent: 'Trocar', ariaLabel: 'Trocar produto', hidden: exemplo, onclick: () => procurar(true) }));
  $('#fotos').replaceChildren(...(p.fotos.length > 1 ? p.fotos.map((u, i) => {
    const b = el('button', { onclick: () => { S.foto = i; mostrarProduto(); salvarEstado(); carregarFoto(); } }, Banco.mini(u, 'Foto ' + (i + 1)));
    b.setAttribute('aria-pressed', i === S.foto); return b;
  }) : []));
}
function procurar(sim, focar = true) {
  $('#procura').hidden = !sim; $('#procura').classList.remove('curta'); $('#atual').hidden = sim || !produto(); $('#cancelar').hidden = !produto();
  if (sim) { listar(); if (focar) $('#q').focus(); }
}
function listar() {
  const ach = Banco.buscar($('#q').value, linha);
  $('#conta').textContent = ach.length + (ach.length === 1 ? ' produto' : ' produtos');
  $('#res').replaceChildren(...ach.slice(0, limite).map(p => el('li', {}, el('button', { onclick: () => escolher(p.c) },
    Banco.mini(p.fotos[0]),
    el('span', {}, el('b', { textContent: p.nome }), el('small', { textContent: [p.c, p.tec].filter(Boolean).join(' · ') }))))));
  if (!ach.length) $('#res').append(el('li', { className: 'vazio', textContent: 'Nenhum produto com foto oficial encontrado. Tente o código ou outra palavra.' }));
  if (ach.length > limite) $('#res').append(el('li', {}, el('button', { className: 'link', textContent: 'Mostrar mais produtos', onclick: () => { limite += 60; listar(); } })));
}
function escolher(c) {
  const p = Banco.get(c); if (!p) return; exemplo = false;
  S = { ...S, c, foto: 0, e: { ...textosPadrao(p), preco: '', extra: '' } };
  mostrarProduto(); procurar(false); salvarEstado(); carregarFoto();
  if (innerWidth < 960) $('.s-prod').scrollIntoView();
}
function montarGrupos() {
  $('#grupos').replaceChildren(...['', ...Banco.grupos()].map(g => {
    const b = el('button', { textContent: g || 'Todos', onclick: () => { linha = g; limite = 30; montarGrupos(); listar(); } }); b.setAttribute('aria-pressed', g === linha); return b;
  }));
}
function aba(id) {
  for (const a of ['criar', 'dados', 'historico']) { $('#' + a).hidden = a !== id; const b = $(`nav [data-aba=${a}]`); a === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }
  if (id === 'historico') mostrarHistorico(); if (id === 'dados') preencherRep(); if (id === 'criar') pintar();
  scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------- meus dados ---------- */
const CAMPOS_REP = ['nome', 'fone', 'email', 'regiao', 'insta'];
const preencherRep = () => CAMPOS_REP.forEach(k => $('#r-' + k).value = rep[k] || '');
function formatarFone(v) {
  const d = digitos(v).slice(0, 11); if (d.length < 3) return d;
  const r = d.slice(2), n = d.length > 10 ? 5 : 4; return `(${d.slice(0, 2)}) ${r.length > n ? r.slice(0, n) + '-' + r.slice(n) : r}`;
}
let voltarGerar = null;
$('#r-fone').addEventListener('input', e => { if (e.target.selectionStart === e.target.value.length) e.target.value = formatarFone(e.target.value); });
$('#dados').addEventListener('submit', e => {
  e.preventDefault();
  const n = Object.fromEntries(CAMPOS_REP.map(k => [k, $('#r-' + k).value.trim()])); n.fone = formatarFone(n.fone); n.insta = n.insta.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/@]/g, '');
  const erros = { nome: !n.nome, fone: !/^\d{10,11}$/.test(digitos(n.fone)) };
  for (const k in erros) { const c = $('#r-' + k).closest('.campo'); c.classList.toggle('erro', erros[k]); c.querySelector('.msg').hidden = !erros[k]; }
  const ruim = Object.keys(erros).find(k => erros[k]); if (ruim) return $('#r-' + ruim).focus();
  rep = n; avisar(gravar('rep', rep) ? 'Dados salvos.' : 'Dados em uso, mas este navegador não permite salvar.'); mostrarRep(); aba('criar');
  const f = voltarGerar; voltarGerar = null; if (f) f();
});

/* ---------- gerar, baixar e compartilhar ---------- */
const blobDe = (cv, tipo) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('imagem')), tipo, .93));
const arquivo = (p, tpl, ext) => `ILUMI_${p.c}_${tpl}_${S.fmt}`.replace(/[^\w-]+/g, '-') + '.' + ext;
function baixar(blob, nome) { const u = URL.createObjectURL(blob), a = el('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
/* Legenda pronta: só junta o que já está na arte com o contato do representante. */
function legendaDe(p) {
  const e = S.e, topo = [e.nome, p.linha && !/sobrepor/i.test(p.linha) ? 'Linha ' + p.linha : ''].filter(Boolean).join(' | ');
  return [topo, [e.sub, 'Ref. ' + p.c].filter(Boolean).join(' · '), '', e.chamada, '', ...e.dif.map(t => '✅ ' + t), e.dif.length ? '' : null, e.preco, e.extra, e.preco || e.extra ? '' : null,
    'Solicite seu orçamento com ' + rep.nome + ':', linkCurto(p)].filter((t, i, a) => t != null && !(t === '' && a[i - 1] === '')).join('\n');
}
async function copiarLegenda() {
  const c = $('#legenda');
  try { await navigator.clipboard.writeText(c.value); } catch { c.select(); document.execCommand('copy'); }
  avisar('Legenda copiada.');
}
async function compartilhar(files, p) {
  const legenda = $('#legenda').value;
  if (navigator.canShare?.({ files })) {
    try { await navigator.share({ files, text: legenda }); } catch (e) { if (e.name !== 'AbortError') avisar('Não foi possível compartilhar. Baixe a imagem e envie pelo WhatsApp.'); }
    return;
  }
  try { await navigator.clipboard.writeText(legenda); } catch {}
  files.forEach(f => baixar(f, f.name)); avisar('Imagem baixada e legenda copiada. Anexe no WhatsApp Web.');
}
async function baixarPdf(a, p) {
  try {
    await carregarJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const k = .5, w = a.cv.width * k, h = a.cv.height * k, doc = new jspdf.jsPDF({ unit: 'pt', format: [w, h], orientation: w > h ? 'l' : 'p' });
    doc.addImage(a.cv.toDataURL('image/jpeg', .93), 'JPEG', 0, 0, w, h);
    a.zonas.forEach(z => doc.link(z.x * k, z.y * k, z.w * k, z.h * k, { url: linkZap(p) }));
    baixar(doc.output('blob'), a.file.name.replace('.png', '.pdf'));
  } catch { avisar('Não foi possível gerar o PDF. Verifique a internet e tente de novo.'); }
}
async function gerar(ids) {
  const p = produto(); if (!p) return avisar('Selecione um produto primeiro.');
  if (!rep.nome || !foneOk()) { voltarGerar = () => gerar(ids); aba('dados'); return avisar('Complete seus dados para gerar a arte.'); }
  const bts = [$('#gerar'), $('#gerar3')]; bts.forEach(b => b.disabled = true);
  try {
    if (!foto) { foto = await Banco.foto(p.fotos[S.foto] || p.fotos[0]); fotoErro = false; }
    await document.fonts.ready;
    const artes = [];
    for (const id of ids) {
      const cv = document.createElement('canvas'), zonas = desenharArte(cv, id, S.fmt, dadosArte(p)), t = TEMPLATES.find(x => x.id === id);
      const png = await blobDe(cv, 'image/png'); artes.push({ cv, zonas, t, png, file: new File([png], arquivo(p, id, 'png'), { type: 'image/png' }) });
    }
    mostrarProntas(artes, p); guardarHistorico(artes, p);
  } catch (e) { console.error(e); avisar('Não foi possível gerar: a foto oficial não carregou. Verifique a internet.'); }
  finally { bts.forEach(b => b.disabled = false); }
}
let urls = [];
function mostrarProntas(artes, p) {
  urls.forEach(u => URL.revokeObjectURL(u)); urls = artes.map(a => URL.createObjectURL(a.png));
  $('#prontaT').textContent = artes.length > 1 ? 'Suas três artes estão prontas' : 'Arte pronta';
  const bt = (t, f, c = 'g') => el('button', { className: 'btn ' + c, textContent: t, onclick: f });
  $('#saida').replaceChildren(...artes.map((a, i) => el('div', {}, el('img', { src: urls[i], alt: `${a.t.nome}: ${S.e.nome}` }),
    bt('Compartilhar', () => compartilhar([a.file], p), 'p'),
    el('div', { className: 'par' }, bt('PNG', () => baixar(a.png, a.file.name)), bt('JPG', async () => baixar(await blobDe(a.cv, 'image/jpeg'), a.file.name.replace('.png', '.jpg'))), bt('PDF', () => baixarPdf(a, p))),
    )));
  $('#legenda').value = legendaDe(p);
  $('#todas').hidden = artes.length < 2;
  $('#todas').replaceChildren(bt('Compartilhar as 3', () => compartilhar(artes.map(a => a.file), p), 'p'), bt('Baixar as 3', async () => { for (const a of artes) { baixar(a.png, a.file.name); await new Promise(r => setTimeout(r, 400)); } }));
  const d = $('#pronta'); if (!d.open) d.showModal(); d.scrollTop = 0;
}

/* ---------- histórico ---------- */
function guardarHistorico(artes, p) {
  const h = ler('historico', []), agora = Date.now();
  artes.forEach((a, i) => {
    const m = document.createElement('canvas'); m.width = 220; m.height = Math.round(220 * a.cv.height / a.cv.width);
    const x = m.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a.cv, 0, 0, m.width, m.height);
    h.unshift({ id: agora + i, quando: agora, mini: m.toDataURL('image/jpeg', .72), tpl: a.t.id, fmt: S.fmt, c: p.c, foto: S.foto, qr: S.qr, e: structuredClone(S.e) });
  });
  h.length = Math.min(h.length, CONFIG.HISTORICO_MAX);
  while (h.length && !gravar('historico', h)) h.pop();
}
function mostrarHistorico() {
  const h = ler('historico', []);
  $('#histTxt').textContent = h.length ? 'Toque em uma arte para abrir, ajustar e gerar de novo. O histórico fica neste aparelho.' : 'As artes que você gerar aparecem aqui, prontas para reutilizar.';
  if (!h.length) return $('#hist').replaceChildren(el('button', { className: 'btn p', textContent: 'Criar arte', onclick: () => aba('criar') }));
  $('#hist').replaceChildren(...h.map(i => el('div', {}, el('button', {
    onclick: () => {
      if (!Banco.get(i.c)) return avisar('Este produto não está mais disponível no banco.');
      exemplo = false; S = { ...S, tpl: i.tpl, fmt: i.fmt, c: i.c, foto: i.foto, qr: i.qr, e: structuredClone(i.e) }; $('#comQr').checked = S.qr; if (S.qr) ligarQr(); mostrarProduto(); procurar(false); atualizar(); aba('criar'); carregarFoto();
    }
  }, el('img', { src: i.mini, alt: '' }), el('b', { textContent: i.e.nome }), el('small', { textContent: 'Ref. ' + i.c + ' · ' + new Date(i.quando).toLocaleDateString('pt-BR') })),
    el('button', { className: 'link', textContent: 'Excluir', ariaLabel: 'Excluir do histórico: ' + i.e.nome, onclick: () => { gravar('historico', ler('historico', []).filter(x => x.id !== i.id)); mostrarHistorico(); } }))));
}

/* ---------- eventos ---------- */
async function ligarQr() {
  try { await carregarJs('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'); if (S.qr && !foneOk()) avisar('O QR Code aparece depois que você preencher o WhatsApp.'); }
  catch { avisar('Não foi possível carregar o QR Code.'); } pintar();
}
EDIT.forEach(k => $('#' + k).addEventListener('input', e => { if (!S.e) return; S.e[k] = e.target.value; salvarEstado(); pintar(); }));
$('#q').addEventListener('focus', () => { if ($('#procura').classList.contains('curta')) procurar(true, false); });
$('#cancelar').onclick = () => { $('#q').value = ''; procurar(false); if (exemplo) { $('#procura').hidden = false; $('#procura').classList.add('curta'); } };
$('#tentar').onclick = () => location.reload();
new IntersectionObserver(([v]) => $('#acoes').classList.toggle('com-mini', !v.isIntersecting), { rootMargin: '-62px 0px -140px' }).observe($('#previa'));
$('#q').addEventListener('input', () => { if ($('#procura').classList.contains('curta')) procurar(true, false); limite = 30; listar(); });
$('#comQr').onchange = e => { S.qr = e.target.checked; salvarEstado(); ligarQr(); };
$('#restaurar').onclick = () => { const p = produto(); if (!p) return; S.e = { ...textosPadrao(p), preco: S.e.preco, extra: S.e.extra }; mostrarProduto(); salvarEstado(); pintar(); };
$('#gerar').onclick = () => gerar([S.tpl]); $('#gerar3').onclick = () => gerar(TEMPLATES.map(t => t.id));
$('#copiar').onclick = copiarLegenda;
$('#mini').onclick = () => $('.s-prev').scrollIntoView();
$('#pronta .x').onclick = () => $('#pronta').close(); $('#pronta').onclick = e => { if (e.target === $('#pronta')) $('#pronta').close(); };
$$('nav button').forEach(b => b.onclick = () => { voltarGerar = null; aba(b.dataset.aba); }); $$('[data-ir]').forEach(b => b.onclick = () => aba(b.dataset.ir));

/* ---------- início ---------- */
function bancoMudou(estado, erro) {
  const b = $('#banco'), n = Banco.todos().length;
  b.className = estado === 'erro' ? 'erro' : estado === 'online' || estado === 'atualizado' ? 'ok' : '';
  b.textContent = { local: 'Conferindo…', online: 'Conectado', atualizado: 'Atualizado', offline: 'Sem conexão', erro: 'Indisponível' }[estado]; b.title = 'Banco de Produtos';
  document.body.classList.remove('carregando'); document.body.classList.toggle('falhou', estado === 'erro'); $('#tentar').hidden = estado !== 'erro';
  if (estado === 'erro') { console.error('Banco de Produtos:', erro); $('#conta').textContent = 'Não foi possível ler o Banco de Produtos. Verifique a internet e tente de novo.'; return; }
  if (estado === 'offline' || (estado === 'online' && n && $('#grupos').children.length)) return;   // os dados na tela já são estes
  // ?p=CODIGO abre direto no produto (link vindo do Banco de Produtos)
  const pedidoUrl = new URLSearchParams(location.search).get('p');
  if (pedidoUrl && Banco.get(pedidoUrl)) { if (S.c !== pedidoUrl) S = { ...S, c: pedidoUrl, foto: 0, e: null }; history.replaceState(null, '', location.pathname); }
  const antes = S.c; let p = produto();
  if (!p) { p = Banco.buscar('conjunto tomada', 'Safira')[0] || Banco.todos()[0]; exemplo = true; S.c = p.c; S.foto = 0; S.e = null; }
  S.e = S.e && 'sub' in S.e ? { ...textosPadrao(p), ...S.e } : textosPadrao(p);
  if (estado === 'atualizado' && antes === p.c) {   // seleções que saíram da ficha não ficam na arte
    const tem = (l, x) => l.some(y => JSON.stringify(y) === JSON.stringify(x));
    S.e.dif = S.e.dif.filter(x => tem(p.dif, x)); S.e.specs = S.e.specs.filter(x => tem(p.specs, x));
  }
  montarGrupos(); listar(); mostrarProduto(); procurar(exemplo, false); $('#atual').hidden = false; $('#procura').classList.toggle('curta', exemplo); atualizar(); carregarFoto();
}
montarFixos(); mostrarRep(); $('#comQr').checked = S.qr; if (S.qr) ligarQr();
{ const im = new Image(); im.onload = () => { logo = im; pintar(); }; im.src = 'logo-ilumi-branco.png'; }
Promise.all([500, 600, 700, 800, 900].map(w => document.fonts.load(w + ' 20px Montserrat', 'Aç'))).then(pintar, () => {});
Banco.carregar(bancoMudou);
