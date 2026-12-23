/* Motor de composição e templates.
   Para criar um novo template, acrescente um item em TEMPLATES: {id, nome, resumo, campos, desenhar(a)}.
   A interface, a prévia, a exportação e o histórico passam a incluí-lo sozinhos. */
const COR = { verde: '#009E3E', verde2: '#007A30', escuro: '#062816', escuro2: '#0A3A20', lima: '#B2DE26', branco: '#FFFFFF' };
const FONTE = 'Montserrat, "Segoe UI", Arial, sans-serif';
const FORMATOS = [
  { id: '1080x1350', nome: 'Vertical', uso: 'WhatsApp e feed', w: 1080, h: 1350, topo: 64, base: 0 },
  { id: '1080x1080', nome: 'Quadrado', uso: 'Feed', w: 1080, h: 1080, topo: 52, base: 0 },
  // no Stories, o Instagram cobre o topo e a base com a própria interface
  { id: '1080x1920', nome: 'Stories', uso: 'Status e Stories', w: 1080, h: 1920, topo: 180, base: 120 },
];
const M = 72; // margem lateral de segurança

const ICONES = {
  raio: 'M13 2 4 14h7l-1 8 9-12h-7z',
  escudo: 'M12 2 4 5v6c0 5 3.4 9 8 11 4.600-2 8-6 8-11V5zM8.500 12l2.500 2.500 4.500-5',
  regua: 'M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4',
  tomada: 'M7 6h10l4 6-4 6H7l-4-6zM8 12h.01M12 10.500h.01M16 12h.01',
  gota: 'M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z',
  chave: 'M14.500 6.500a4.500 4.500 0 0 1 5.500-3l-3 3 1.500 2 3-2.500a4.500 4.500 0 0 1-6.500 5L7 19a2.100 2.100 0 0 1-3-3l8-8a4.500 4.500 0 0 1 2.500-1.500z',
  cabo: 'M8 3v5M14 3v5M6 8h10v3a5 5 0 0 1-10 0zM11 16v2a3 3 0 0 0 6 0v-1a2 2 0 0 1 4 0v4',
  termo: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v8',
  casa: 'M3 11 12 4l9 7M6 9.500V20h12V9.500M10 20v-5h4v5',
  caixa: 'M3 7.500 12 3l9 4.500v9L12 21l-9-4.500zM3 7.500l9 4.500 9-4.500M12 12v9',
  check: 'M4 12.500 9.500 18 20 6.500',
  fone: 'M12 3a9 9 0 0 0-7.800 13.500L3 21l4.600-1.200A9 9 0 1 0 12 3zM8.500 8c0 4 3.500 7.500 7.500 7.500l1-2-2.500-1.200-1 1c-1.300-.6-2.200-1.500-2.800-2.800l1-1L10.500 7z',
};
const ICONE_DE = [
  [/certific|prote|ip\d|segur|terra|flamab|rohs/i, 'escudo'], [/indicad|resid|ambiente|casa/i, 'casa'], [/cabo|fio|vias/i, 'cabo'],
  [/tomada|pino|plugue|2p|usb/i, 'tomada'], [/tens|corrente|pot[eê]n|bivolt|volt/i, 'raio'], [/temper|uv/i, 'termo'],
  [/tamanho|compr|medida|dimens|[aâ]ngulo/i, 'regua'], [/cor\b|cor:/i, 'gota'], [/instal|embutir|sobrep|fixa|borne|mont|parafuso|suporte|monobloco/i, 'chave'],
  [/caixa|pacote|material|termopl/i, 'caixa'],
];
const iconeDe = t => (ICONE_DE.find(x => x[0].test(t)) || [0, 'check'])[1];

/* ---------- ferramentas de desenho ---------- */
class Arte {
  constructor(ctx, formato, dados) {
    Object.assign(this, { x: ctx, W: formato.w, H: formato.h, topo: formato.topo, base: formato.base, id: formato.id, d: dados });
    ctx.textBaseline = 'alphabetic';
  }
  fonte(peso, px) { this.x.font = `${peso} ${px}px ${FONTE}`; }
  linhas(t, larg) {
    if (String(t).includes('\n')) return String(t).split('\n').flatMap(s => this.linhas(s, larg));
    const out = []; let l = '';
    // número e unidade (ou a palavra que ele conta) nunca se separam
    const s = String(t).replace(/(^|[\s(])(\d[\d,./+x]*) (?=[A-Za-zÀ-ú°])/g, '$1$2\u00a0').replace(/\b(NBR|TÜV|INMETRO) (?=\S)/g, '$1\u00a0').replace(/ (?=\S{1,2}$)/, '\u00a0').replace(/ (·) /g, '\u00a0$1 ');
    for (const w of s.split(/[ \t]+/).filter(Boolean)) {
      const n = l ? l + ' ' + w : w;
      if (l && this.x.measureText(n).width > larg) { out.push(l); l = w; } else l = n;
    }
    if (l) out.push(l); return out;
  }
  /* Maior corpo em que o texto cabe na caixa. Se nem no mínimo couber, corta com reticências. */
  caber(t, { larg, alt = 1e9, max, min = 20, peso = 500, entre = 1.2, nl = 9, eq = false }) {
    for (let px = max; ; px -= 2) {
      this.fonte(peso, px);
      const ls = this.linhas(t, larg), cabe = ls.length <= nl && ls.length * px * entre <= alt && ls.every(l => this.x.measureText(l).width <= larg);
      if (cabe || px <= min) {
        const n = Math.max(1, Math.min(nl, Math.floor(alt / (px * entre))));
        if (ls.length > n) {
          ls.length = n; let u = ls[n - 1];
          while (u && this.x.measureText(u + '…').width > larg) u = u.slice(0, -1);
          ls[n - 1] = u.replace(/[\s,;:(+–-]+$/, '') + '…';
        }
        if (eq && cabe && ls.length > 1) {   // equilibra as linhas do título
          let a = larg * .4, b = larg;
          while (b - a > 4) { const m = (a + b) / 2, t2 = this.linhas(t, m); t2.length <= ls.length && t2.every(l => this.x.measureText(l).width <= m) ? b = m : a = m; }
          ls.splice(0, 9, ...this.linhas(t, b));
        }
        return { ls, px, peso, entre, h: ls.length * px * entre };
      }
    }
  }
  /* Texto corrido: se não couber, tira frases inteiras do fim em vez de cortar no meio. */
  paragrafo(t, op) {
    const fs = Banco.frases(t), cabe = s => { const b = this.caber(s, op); return b.ls.at(-1)?.endsWith('…') ? null : b; };
    for (let n = fs.length; n > 0; n--) { const b = cabe(fs.slice(0, n).join(' ')); if (b) return b; }
    for (const f of fs) for (let s = f; ; ) {   // depois, orações do fim (sempre em uma vírgula)
      const b = cabe(s); if (b) return b;
      const i = s.lastIndexOf(', '); if (i < 15) break; s = s.slice(0, i) + (/[.!?]$/.test(f) ? '.' : '');
    }
    return this.caber(t, op);
  }
  /* Desenha um bloco medido por caber(); y é o topo. Devolve a base. */
  bloco(b, x, y, cor, alinh = 'left') {
    this.fonte(b.peso, b.px); this.x.fillStyle = cor; this.x.textAlign = alinh;
    b.ls.forEach((l, i) => this.x.fillText(l, x, y + i * b.px * b.entre + b.px * (.36 + b.entre / 2)));
    this.x.textAlign = 'left'; return y + b.h;
  }
  ret(x, y, w, h, r, cor) { this.x.beginPath(); this.x.roundRect(x, y, w, h, r); this.x.fillStyle = cor; this.x.fill(); }
  icone(n, x, y, t, cor, esp = 2) {
    const c = this.x; c.save(); c.translate(x, y); c.scale(t / 24, t / 24);
    c.strokeStyle = cor; c.lineWidth = esp; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(ICONES[n])); c.restore();
  }
  /* Verde ILUMI com luz central e malha fina, como nos materiais impressos. */
  fundo(cor, luz, lx, ly, raio) {
    const c = this.x; c.fillStyle = cor; c.fillRect(0, 0, this.W, this.H);
    const g = c.createRadialGradient(lx, ly, 0, lx, ly, raio); g.addColorStop(0, luz); g.addColorStop(1, luz + '00');
    c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    c.strokeStyle = 'rgba(255,255,255,.045)'; c.lineWidth = 1; c.beginPath();
    for (let i = 36.5; i < this.W; i += 36) { c.moveTo(i, 0); c.lineTo(i, this.H); }
    for (let i = 36.5; i < this.H; i += 36) { c.moveTo(0, i); c.lineTo(this.W, i); }
    c.stroke();
  }
  /* Logotipo oficial, sempre na proporção original. */
  logo(x, y, w, alinh = 'left') {
    const im = this.d.logo; if (!im) return 0; const h = w * im.naturalHeight / im.naturalWidth;
    this.x.drawImage(im, alinh === 'center' ? x - w / 2 : alinh === 'right' ? x - w : x, y, w, h); return h;
  }
  /* Foto oficial apoiada em uma linha de base comum, com sombra de contato: todos os produtos
     ficam alinhados do mesmo jeito, qualquer que seja a proporção da foto. */
  produto(x, y, w, h, { max = 1.5 } = {}) {
    const f = this.d.foto, c = this.x, cx = x + w / 2;
    if (!f) {
      this.fonte(600, 26); c.fillStyle = 'rgba(255,255,255,.7)'; c.textAlign = 'center';
      c.fillText(this.d.fotoErro ? 'Foto indisponível' : 'Carregando foto oficial…', cx, y + h * .6); c.textAlign = 'left'; return;
    }
    const k = Math.min(w / f.sw, h / f.sh, max), dw = f.sw * k, dh = f.sh * k, e = this.esc();
    const piso = y + h - Math.max(0, h - dh) * .42;   // peças baixas sobem para perto do centro
    if (!f.opaca) {
      c.save(); c.translate(cx, piso - 2); c.scale(1, .09);
      const r = dw * .56, g = c.createRadialGradient(0, 0, r * .15, 0, 0, r); g.addColorStop(0, `rgba(0,14,6,${f.escura ? .3 : .55})`); g.addColorStop(1, 'rgba(0,14,6,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
    }
    c.save();
    if (!f.opaca) { c.shadowColor = 'rgba(0,14,6,.38)'; c.shadowBlur = 34 * e; c.shadowOffsetY = 14 * e; }
    if (f.opaca) { c.beginPath(); c.roundRect(cx - dw / 2, piso - dh, dw, dh, 28); c.clip(); }
    c.imageSmoothingQuality = 'high'; c.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, cx - dw / 2, piso - dh, dw, dh); c.restore();
  }
  /* Placa de cantos chanfrados, a forma base das artes. c = corte de cada canto [se, sd, id, ie]. */
  placa(x, y, w, h, cor, c = [0, 60, 0, 60], r = 22) {
    const k = this.x, [a, b, d, e] = c, ps = [[x + a, y], [x + w - b, y], [x + w, y + b], [x + w, y + h - d], [x + w - d, y + h], [x + e, y + h], [x, y + h - e], [x, y + a]]
      .filter((p, i, l) => i === 0 || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]);
    if (!a) ps.pop(); const n = ps.length, m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    k.beginPath(); k.moveTo(...m(ps[n - 1], ps[0]));
    ps.forEach((p, i) => { const q = ps[(i + 1) % n], o = ps[(i + n - 1) % n]; k.arcTo(...p, ...m(p, q), Math.min(r, Math.hypot(p[0] - q[0], p[1] - q[1]) / 2.2, Math.hypot(p[0] - o[0], p[1] - o[1]) / 2.2)); });
    k.closePath(); k.fillStyle = cor; k.fill();
  }
  /* Produto escuro (ou preto e branco) pede palco lima; os claros ficam no verde ILUMI. */
  get escuro() { const f = this.d.foto; return !!(f && (f.escura || f.mista)); }
  grad(y, h, a, b) { const g = this.x.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  /* A própria foto oficial, desfocada, nas bordas: dá profundidade. O desfoque é feito por redução,
     porque o filtro do canvas não existe no Safari do iPhone. */
  borrao(cx, cy, tam, ang) {
    const f = this.d.foto, c = this.x; if (!f || f.opaca) return;
    if (!f.borrao) {
      const tela = n => { const k = document.createElement('canvas'); k.width = k.height = n; const z = k.getContext('2d'); z.imageSmoothingQuality = 'high'; return [k, z]; };
      const m = 250 / Math.max(f.sw, f.sh); let [k, z] = tela(320); z.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, 160 - f.sw * m / 2, 160 - f.sh * m / 2, f.sw * m, f.sh * m);
      for (const n of [160, 80, 40, 80, 160, 320]) { const [k2, z2] = tela(n); z2.drawImage(k, 0, 0, n, n); k = k2; } f.borrao = k;
    }
    c.save(); c.translate(cx, cy); c.rotate(ang); c.drawImage(f.borrao, -tam * .64, -tam * .64, tam * 1.28, tam * 1.28); c.restore();
  }
  /* Dado principal do produto, lido dos dados técnicos, para o selo. */
  dado() {
    const ps = String(this.d.e.sub || '').split(' · ').map(s => s.trim()).filter(Boolean), so = v => v.replace(/,0$/, '');
    for (const [re, f] of [[/^([\d,]+) mm$/, m => [so(m[1]), 'MM']], [/^([\d,]+) m$/, m => [so(m[1]), so(m[1]) === '1' ? 'METRO' : 'METROS']], [/^([\d,]+) A$/, m => [m[1], 'AMPERES']],
      [/^(\d+[º°"])$/, m => [m[1], '']], [/^Bivolt$/i, () => ['BIVOLT', '']], [/^(\d+) W$/, m => [m[1], 'WATTS']], [/^(\d+x\d+)$/, m => [m[1], '']]])
      for (const s of ps) { const m = re.exec(s); if (m) return { v: f(m), resto: ps.filter(x => x !== s), ps }; }
    return { v: null, resto: ps, ps };
  }
  selo([v, u], cx, cy, r, fundo = COR.branco, cor = COR.escuro) {
    const c = this.x, n = 18; c.save(); c.shadowColor = 'rgba(0,14,6,.28)'; c.shadowBlur = 22 * this.esc(); c.shadowOffsetY = 8 * this.esc();
    c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, k = i % 2 ? r * .88 : r; c.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); }
    c.closePath(); c.lineJoin = 'round'; c.fillStyle = fundo; c.fill(); c.restore();
    const b = this.caber(v, { larg: r * 1.42, max: r * .82, min: 18, peso: 900, nl: 1, entre: 1 }), s = u && this.caber(u, { larg: r * 1.3, max: r * .27, min: 14, peso: 800, nl: 1, entre: 1 });
    const hv = b.px * .72, ht = hv + (s ? s.px * .72 + r * .14 : 0), y = this.texto(b, cx, cy - ht / 2, cor, 'center'); if (s) this.texto(s, cx, y + r * .14, cor, 'center');
  }
  /* Lista com pontos ligados por um fio. Devolve a base. */
  pontos(its, x, y, larg, px, cor, bola) {
    const c = this.x, bs = its.map(t => this.caber(t, { larg: larg - 34, max: px, min: 19, peso: 700, nl: 2, entre: 1.15 })), ys = []; let yy = y;
    for (const b of bs) { ys.push(yy + b.px * .575); yy = this.bloco(b, x + 34, yy, cor) + px * .55; }
    c.fillStyle = bola; if (ys.length > 1) c.fillRect(x + 7, ys[0], 2, ys.at(-1) - ys[0]); ys.forEach(v => { c.beginPath(); c.arc(x + 8, v, 8, 0, 7); c.fill(); }); return yy - px * .55;
  }
  esc() { return this.x.getTransform().a; } // a sombra do canvas não acompanha a escala da prévia
  pilula(t, x, y, { px = 24, fundo = COR.escuro, cor = COR.lima, peso = 800, alinh = 'left', h = px * 2.1, larg = 1e9 } = {}) {
    const b = this.caber(t, { larg: larg - px * 2, max: px, min: 16, peso, nl: 1 });
    const w = this.x.measureText(b.ls[0]).width + px * 2, x0 = alinh === 'right' ? x - w : alinh === 'center' ? x - w / 2 : x;
    this.ret(x0, y, w, h, h / 2, fundo); this.bloco(b, x0 + w / 2, y + (h - b.h) / 2, cor, 'center'); return { x: x0, w, h };
  }
  cta(t, x, y, w, h, px, { fundo = COR.lima, cor = COR.escuro } = {}) {
    this.ret(x, y, w, h, Math.min(h / 2, 46), fundo);
    const b = this.caber(t, { larg: w - 64, alt: h - 16, max: px, min: 20, peso: 800, nl: 2, entre: 1.12 });
    this.bloco(b, x + w / 2, y + (h - b.h) / 2, cor, 'center'); this.d.zonas.push({ x, y, w, h });
  }
  /* Preço ou condição: só existe se o representante escrever. Desenha acima de "fim" e devolve o novo limite. */
  preco(x, fim, w, vao, { fundo = COR.lima, cor = COR.escuro } = {}) {
    const { preco, extra } = this.d.e; if (!preco && !extra) return fim;
    const h = this.id === '1080x1080' ? 100 : this.st ? 140 : 116, y = fim - h, m = 36; this.placa(x, y, w, h, fundo, [0, 30, 0, 30], 18);
    if (preco && extra) {
      const wp = (w - 2 * m) * .6, p = this.caber(preco, { larg: wp - 24, max: this.st ? 60 : 52, min: 24, peso: 900, nl: 1 }), e = this.caber(extra, { larg: w - 2 * m - wp - 28, alt: h - 20, max: this.st ? 32 : 26, min: 18, peso: 700, nl: 3, entre: 1.2 });
      this.bloco(p, x + m, y + (h - p.h) / 2, cor); this.x.globalAlpha = .35; this.x.fillStyle = cor; this.x.fillRect(x + m + wp, y + 24, 2, h - 48); this.x.globalAlpha = 1; this.bloco(e, x + m + wp + 28, y + (h - e.h) / 2, cor);
    } else { const b = this.caber(preco || extra, { larg: w - 2 * m, alt: h - 16, max: preco ? 56 : 34, min: 20, peso: preco ? 900 : 700, nl: 2, entre: 1.1 }); this.bloco(b, x + w / 2, y + (h - b.h) / 2, cor, 'center'); }
    return y - vao;
  }
  /* Cabeçalho igual em todos os modelos: logotipo à esquerda, referência à direita. Devolve a base. */
  topoArte(q, ref = {}) {
    const lh = this.logo(M, this.topo, q ? 190 : this.st ? 250 : 220), px = q ? 22 : this.st ? 28 : 24;
    this.pilula('Ref. ' + this.d.p.c, this.W - M, this.topo + (lh - px * 2) / 2, { alinh: 'right', px, h: px * 2, ...ref }); return this.topo + lh;
  }
  /* Bloco de texto com altura óptica: y é o topo das letras, devolve a base delas (sem a entrelinha). */
  texto(b, x, y, cor, alinh) { const s = b.px * (b.entre - .72) / 2; this.bloco(b, x, y - s, cor, alinh); return y + b.h - 2 * s; }
  /* Título: duas linhas sempre que couber em corpo grande; três só para nomes longos. */
  titulo(op) {
    const t = caixaAlta(this.d.e.nome), b = this.caber(t, { ...op, min: Math.round(op.max * (this.st ? .56 : .64)), nl: 2, eq: true, peso: 900, entre: 1.03 });
    return b.ls.length <= 2 && !b.ls.at(-1).endsWith('…') && b.ls.every(l => (this.fonte(900, b.px), this.x.measureText(l).width <= op.larg)) ? b : this.caber(t, { ...op, nl: 3, eq: true, peso: 900, entre: 1.03 });
  }
  /* Título em duas cores: a primeira linha e o restante. Devolve a base. */
  duas(b, x, y, c1, c2) { const n = b.ls.length, p = { ...b, ls: [b.ls[0]], h: b.px * b.entre }; if (n < 2) return this.texto(p, x, y, c2);
    this.texto(p, x, y, c1); return this.texto({ ...b, ls: b.ls.slice(1), h: b.px * b.entre * (n - 1) }, x, y + b.px * b.entre, c2); }
  linha(t, x, y, cor, px = 26) {
    const c = this.x; c.save(); if ('letterSpacing' in c) c.letterSpacing = '2px';
    const b = this.caber(String(t).toUpperCase(), { larg: this.W - 2 * M, max: px, min: 18, peso: 800, nl: 1 }); const f = this.texto(b, x, y, cor); c.restore(); return f;
  }
  /* Borda de papel rasgado: preenche de y até o fim da arte. */
  rasgo(y, cor, s) {
    const c = this.x; c.beginPath(); c.moveTo(0, this.H); let n = s;
    for (let i = 0; i <= this.W; i += 12) { n = (n * 16807) % 2147483647; c.lineTo(i, y + Math.sin(i / 97 + s) * 5 + Math.sin(i / 31 + s * 2) * 2.500 + (n / 2147483647 - .5) * 6); }
    c.lineTo(this.W, this.H); c.fillStyle = cor; c.fill();
  }
  /* Rodapé com borda de papel rasgado e o contato. Ocupa a largura toda; o conteúdo respeita a área segura. Devolve o topo. */
  get st() { return this.id === '1080x1920'; }
  get hRodape() { return this.st ? (this.d.qr ? 350 : 372) : this.d.qr ? 262 : 196; }
  contato(fundo = COR.escuro) {
    const r = this.d.rep, c = this.x, q = this.d.qr, k = this.st ? 1.25 : 1, h = this.hRodape, y = this.H - this.base - h, fim = this.W - M;
    this.rasgo(y - 9, 'rgba(150,235,120,.38)', 7); this.rasgo(y, fundo, 7);
    c.globalAlpha = !r.nome || !r.fone ? .6 : 1;
    const bf = this.caber(r.fone || '(00) 00000-0000', { larg: 380 * k, max: 38 * k, min: 24, peso: 900, nl: 1 }), bc = this.caber('SOLICITE SEU ORÇAMENTO', { larg: 330 * k, max: 20 * k, min: 16, peso: 800, nl: 1 }); this.fonte(900, bf.px);
    const hp = (q ? 92 : 108) * k, ic = hp * .5, wt = this.x.measureText(bf.ls[0]).width; this.fonte(800, bc.px); const wp = Math.max(wt, this.x.measureText(bc.ls[0]).width) + ic + 74, lq = q ? 196 * k : 0;
    const pil = (x, yy) => {   // botão de orçamento com o WhatsApp dentro
      this.ret(x, yy, wp, hp, 30, COR.lima); this.icone('fone', x + 28, yy + (hp - ic) / 2, ic, COR.escuro, 1.900);
      const tx = x + 28 + ic + 18, y0 = yy + (hp - bc.h - bf.h) / 2 + 1; this.bloco(bf, tx, this.bloco(bc, tx, y0, COR.escuro), COR.escuro); this.d.zonas.push({ x, y: yy, w: wp, h: hp });
    };
    if (this.st && !q) {   // Stories: nome e contatos na largura toda e um botão grande embaixo
      const L = fim - M, ha = 128, n1 = this.caber('Fale com seu representante ILUMI', { larg: L, max: 32, peso: 600, nl: 1 }), n2 = this.caber(r.nome || 'Seu nome aqui', { larg: L, max: 62, min: 34, peso: 800, nl: 1 });
      const inf = [r.email, r.insta && '@' + r.insta.replace(/^@/, ''), r.regiao].filter(Boolean), n3 = inf.length && this.caber(inf.join('  |  '), { larg: L, max: 30, min: 18, peso: 500, nl: 1 });
      let yy = y + 34; yy = this.bloco(n1, M, yy, COR.lima); yy = this.bloco(n2, M, yy, COR.branco) + 2; if (n3) this.bloco(n3, M, yy, COR.branco);
      const b1 = this.caber('SOLICITE SEU ORÇAMENTO', { larg: L * .42, max: 34, min: 20, peso: 800, nl: 2, entre: 1.1 }), b2 = this.caber(r.fone || '(00) 00000-0000', { larg: L * .46, max: 54, min: 28, peso: 900, nl: 1 }); this.fonte(900, b2.px);
      const w2 = this.x.measureText(b2.ls[0]).width, ya = y + h - ha; this.ret(M, ya, L, ha, 36, COR.lima); this.bloco(b1, M + 40, ya + (ha - b1.h) / 2, COR.escuro);
      this.bloco(b2, fim - 40 - w2, ya + (ha - b2.h) / 2, COR.escuro); this.icone('fone', fim - 40 - w2 - 78, ya + (ha - 60) / 2, 60, COR.escuro, 1.900); this.d.zonas.push({ x: M, y: ya, w: L, h: ha });
      c.globalAlpha = 1; return y - 14;
    }
    const larg = q ? fim - lq - 36 - M : fim - wp - 32 - M;
    const info = [r.email, r.insta && '@' + r.insta.replace(/^@/, ''), r.regiao].filter(Boolean);
    const l1 = this.caber('Fale com seu representante ILUMI', { larg, max: 25 * k, min: 18, peso: 600, nl: 1 });
    const l2 = this.caber(r.nome || 'Seu nome aqui', { larg, max: 42 * k, min: 28, peso: 800, nl: q ? 1 : 2, entre: 1.1 });
    let l3 = info.length && this.caber(info.join('  |  '), { larg, max: 24 * k, min: 20, peso: 500, nl: 1 });
    if (l3 && l3.ls[0].endsWith('…')) l3 = this.caber(info.length > 2 ? info[0] + '\n' + info.slice(1).join('  |  ') : info.join('\n'), { larg, max: 23 * k, min: 16, peso: 500, nl: 2, entre: 1.25 });
    const v = 14, ht = l1.h + l2.h + (l3 ? l3.h : 0) + 8 + (q ? hp + v : 0); let yy = y + 6 + (h - ht) / 2;
    yy = this.bloco(l1, M, yy, COR.lima) + 2; yy = this.bloco(l2, M, yy, COR.branco) + 4;
    if (q) { pil(M, yy + 2); yy += hp + v; } else pil(fim - wp, y + 6 + (h - hp) / 2);
    if (l3) this.bloco(l3, M, yy, COR.branco);
    c.globalAlpha = 1;
    if (q) {
      const x0 = fim - lq, y0 = y + 6 + (h - lq) / 2, n = q.getModuleCount(), t = Math.floor(lq / (n + 6)), mg = Math.round((lq - n * t) / 2), yr = Math.round(y0); this.ret(x0, yr, lq, lq, 20, '#fff'); c.fillStyle = COR.escuro;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) c.fillRect(x0 + mg + j * t, yr + mg + i * t, t, t);
      this.d.zonas.push({ x: x0, y: yr, w: lq, h: lq });
    }
    return y - 14;
  }
}

const caixaAlta = t => String(t).toUpperCase().replace(/(\d)(MM²|MM|M|KG|K)(?=\W|$)/g, (_, n, u) => n + ({ 'MM²': 'mm²', MM: 'mm', M: 'm', KG: 'kg', K: 'K' })[u]);

const TEMPLATES = [
  {
    id: 'destaque', nome: 'Destaque', resumo: 'Produto gigante, com selo', campos: ['chamada', 'sub'],
    desenhar(a) {
      const { W, H, d } = a, q = a.id === '1080x1080', st = a.st, esc = a.escuro, yc = H - a.base - a.hRodape, px = 40, py = a.topo - 22, ph = yc - 34 - py, pw = W - 2 * px, X = 84, L = W - 2 * X;
      const [c1, c2, ct, bola] = esc ? [COR.verde2, COR.escuro, COR.escuro, COR.verde2] : [COR.escuro, COR.branco, COR.branco, COR.lima];
      a.fundo(COR.escuro, '#0E5A30', W * .7, H * .45, W * .9);
      a.borrao(W * (st ? .53 : .57), st ? 70 : py - 14, q ? 230 : st ? 360 : 280, .5);
      // camadas: branco, lima (ou verde) e o painel
      a.placa(px + 190, py + 120, pw - 176, ph - 100, COR.branco, [0, 90, 54, 0]); a.placa(px, py, pw, ph, esc ? COR.verde : COR.lima, [0, 120, 90, 60]);
      a.placa(px + 14, py + 14, pw - 28, ph - 28, esc ? a.grad(py, ph, '#C4EC3C', '#9CCB14') : a.grad(py, ph, '#00AC45', '#007E31'), [0, 150, 60, 96]);
      a.borrao(-26, py + ph + 6, q ? 240 : st ? 380 : 320, -.6); a.borrao(W + 34, py + ph * .42, q ? 200 : st ? 290 : 250, .9);
      let y;
      if (esc) { a.placa(px + 14, py + 14, 292, q ? 92 : 104, COR.escuro, [0, 0, 40, 0]); a.logo(X, py + 14 + ((q ? 92 : 104) - 190 * (d.logo ? d.logo.naturalHeight / d.logo.naturalWidth : .25)) / 2, 190); y = py + 14 + (q ? 92 : 104); }
      else { y = a.topo + (q ? 12 : 22); y += a.logo(X, y, q ? 190 : st ? 240 : 214); }
      a.pilula('Ref. ' + d.p.c, W - X - 46, a.topo + (q ? 12 : 22), { alinh: 'right', px: q ? 22 : st ? 28 : 24, h: q ? 44 : st ? 56 : 48 });
      y = a.linha(d.p.selo, X, y + (q ? 30 : st ? 72 : 48), esc ? COR.verde2 : COR.escuro, q ? 24 : st ? 34 : 28) + (q ? 18 : st ? 30 : 24);
      y = a.duas(a.titulo({ larg: L, alt: q ? 170 : st ? 350 : 290, max: q ? 78 : st ? 116 : 104, min: 38 }), X, y, c1, c2) + (q ? 26 : st ? 56 : 40);
      const fim = a.preco(X, py + ph - (q ? 40 : 54), L, q ? 16 : 24, esc ? { fundo: COR.escuro, cor: COR.lima } : {}), f = d.foto, larga = f && f.sw / f.sh > 1.35, { v, resto, ps } = a.dado(), R = q ? 78 : st ? 124 : 98;
      if (larga) {   // peça larga: texto em cima, foto na largura toda
        if (d.e.chamada) y = a.texto(a.caber(d.e.chamada, { larg: L, max: q ? 27 : st ? 40 : 32, min: 24, peso: 600, nl: 3, eq: true, entre: 1.3 }), X, y, ct) + (q ? 18 : st ? 36 : 28);
        const sel = v && fim - y - 60 > R * 2.4, s = (sel ? resto : ps).join(' · '); if (s) y = a.texto(a.caber(s, { larg: L, max: q ? 24 : st ? 34 : 28, min: 19, peso: 800, nl: 1 }), X, y, ct) + 10;
        a.produto(X - 26, y + 14, L + 52, fim - y - 14, { max: 1.7 }); if (sel) a.selo(v, X + R - 10, y + R + 22, R); return a.contato();
      }
      const cw = L * .4, by = y; let yy = y;
      a.produto(X + cw + 8, by - (q ? 6 : 10), W - 34 - X - cw - 8, fim - by + (q ? 6 : 10), { max: st ? 2 : 1.7 });
      const rs = v ? Math.min(R, (fim - y) * .19) * 2 + 26 : 60;   // o selo tem lugar reservado
      const ch = (reserva, min) => a.caber(d.e.chamada, { larg: cw, alt: Math.max(120, fim - y - rs - reserva), max: q ? 27 : st ? 42 : 33, min, peso: 600, nl: 9, entre: 1.3 });
      let bc = d.e.chamada && ch(q ? 70 : st ? 190 : 100, 22); if (bc && bc.ls.at(-1).endsWith('…')) bc = ch(10, 18);   // sem espaço, a lista cede lugar à frase
      if (bc) yy = a.texto(bc, X, yy, ct) + (q ? 24 : st ? 52 : 36);
      const lp = q ? 24 : st ? 36 : 28, its = (v ? resto : ps).slice(0, Math.max(0, Math.floor((fim - yy - rs) / (lp * 1.75))));
      if (its.length) yy = a.pontos(its, X, yy, cw, lp, ct, bola) + (st ? 40 : 20);
      if (v) { const r = Math.min(R, (fim - yy) / 2); a.selo(v, X + 26 + r, Math.min(yy + r + (q ? 4 : 18), fim - r), r); }
      a.contato();
    },
  },
  {
    id: 'beneficios', nome: 'Diferenciais', resumo: 'Até três motivos para comprar', campos: ['chamada', 'dif', 'sub'],
    desenhar(a) {
      const { W, H, d } = a, q = a.id === '1080x1080', L = W - 2 * M, st = a.st, esc = a.escuro, yc = H - a.base - a.hRodape;
      a.fundo('#008A36', '#00B149', W * .3, H * .6, W * .9); a.borrao(W * (st ? .53 : .57), st ? 70 : a.topo - 30, q ? 220 : st ? 360 : 280, .6);
      let y = a.topoArte(q) + (q ? 32 : st ? 78 : 50);
      y = a.linha(d.p.selo, M, y, COR.escuro, q ? 24 : st ? 34 : 28) + (q ? 18 : st ? 30 : 24);
      y = a.duas(a.titulo({ larg: L, alt: q ? 140 : st ? 330 : 250, max: q ? 66 : st ? 108 : 88, min: 36 }), M, y, COR.escuro, COR.branco) + (q ? 24 : st ? 48 : 34);
      if (d.e.chamada) y = a.texto(a.caber(d.e.chamada, { larg: L, max: q ? 26 : st ? 39 : 31, min: 23, peso: 600, nl: 3, eq: true, entre: 1.3 }), M, y, COR.branco) + (q ? 30 : st ? 76 : 48);
      const fim = a.preco(M, yc - (q ? 34 : st ? 64 : 44), L, q ? 28 : st ? 48 : 40), its = d.e.dif.slice(0, 3), n = its.length, hh = fim - y;
      // palco do produto e, por cima, o painel dos diferenciais com a camada lima atrás
      const px = n ? 500 : M, pw = W - M - px + 16;
      a.placa(n ? 36 : M, y + hh * .12, n ? 520 : L, hh * .88, esc ? a.grad(y, hh, '#C4EC3C', '#9CCB14') : a.grad(y, hh, '#007A30', '#004F20'), [70, 0, 0, 40], 30);
      if (n) { a.placa(px + 34, y - 16, pw - 10, hh * .6, COR.lima, [0, 70, 0, 0], 30); a.placa(px - 16, y + hh * .5, pw * .6, hh * .5 + 16, esc ? COR.verde : COR.lima, [0, 0, 0, 60], 30); a.placa(px, y, pw, hh, a.grad(y, hh, '#0D4526', '#04190D'), [0, 56, 0, 56], 30); }
      const sb = d.e.sub ? (q ? 46 : st ? 72 : 54) : 0;
      a.produto(n ? 26 : M + 40, y - (q ? 6 : 14), n ? px + 16 - 26 : L - 80, hh - sb - (q ? 8 : 16), { max: 1.7 });
      if (sb) { const w = n ? px - 36 - 28 : L - 80, b = a.caber(d.e.sub, { larg: w - 50, alt: sb, max: q ? 22 : st ? 30 : 25, min: 17, peso: 800, nl: 2, entre: 1.12, eq: true }); a.bloco(b, (n ? 36 : M + 40) + w / 2 + (n ? 8 : 0), fim - sb - 6 + (sb - b.h) / 2, esc ? COR.escuro : COR.branco, 'center'); }
      const bx = px + 34, bw = pw - 64, bh = (hh - 24) / Math.max(1, n), ic = Math.min(q ? 72 : st ? 100 : 88, bh - 26), tx = bx + ic + 22, tw = bx + bw - tx;
      its.forEach((t, i) => {
        const yy = y + 12 + i * bh, c = a.x; if (i) { c.fillStyle = 'rgba(178,222,38,.32)'; c.fillRect(bx, yy, bw, 2); }
        c.beginPath(); c.arc(bx + ic / 2, yy + bh / 2, ic / 2 - 1.5, 0, 7); c.strokeStyle = COR.lima; c.lineWidth = 3; c.stroke(); a.icone(iconeDe(t), bx + ic * .24, yy + bh / 2 - ic * .26, ic * .52, COR.lima, 1.8);
        const inteiro = f => { const b = f(23); return b.ls.at(-1).endsWith('…') ? f(18) : b; }, m = /^([^:]{3,30}):\s*(.+)$/.exec(t);
        if (m) {
          const r = a.caber(m[1], { larg: tw, max: q ? 22 : st ? 29 : 25, min: 17, peso: 600, nl: 1 });
          const b = inteiro(min => a.paragrafo(m[2].charAt(0).toUpperCase() + m[2].slice(1), { larg: tw, alt: bh - r.h - 14, max: q ? 30 : st ? 40 : 34, min, peso: 800, entre: 1.16 }));
          a.bloco(b, tx, a.bloco(r, tx, yy + (bh - r.h - b.h) / 2, COR.lima), COR.branco);
        } else { const b = inteiro(min => a.caber(t, { larg: tw, alt: bh - 14, max: q ? 30 : st ? 40 : 34, min, peso: 800, entre: 1.16 })); a.bloco(b, tx, yy + (bh - b.h) / 2, COR.branco); }
      });
      a.contato();
    },
  },
  {
    id: 'comercial', nome: 'Oferta comercial', resumo: 'Ficha para enviar ao cliente', campos: ['impacto', 'desc', 'specs'],
    desenhar(a) {
      const { W, H, d } = a, q = a.id === '1080x1080', L = W - 2 * M, st = a.st, esc = a.escuro, yc = H - a.base - a.hRodape;
      a.fundo(COR.escuro, '#0C4A28', W * .25, H * .4, W * .95); a.borrao(W * (st ? .53 : .57), st ? 70 : a.topo - 30, q ? 220 : st ? 360 : 280, .6);
      let y = a.topoArte(q, { fundo: COR.verde, cor: COR.branco }) + (q ? 34 : st ? 84 : 54);
      const ti = d.e.impacto && a.caber(caixaAlta(d.e.impacto), { larg: L, alt: q ? 136 : st ? 250 : 220, max: q ? 66 : st ? 104 : 90, min: 36, peso: 900, nl: 2, eq: true, entre: 1.04 });
      if (ti) { const h = ti.ls.length; y = (h > 1 ? a.duas(ti, M, y, COR.branco, COR.lima) : a.texto(ti, M, y, COR.branco)) + (q ? 28 : st ? 76 : 44); }
      // faixa lima com as especificações, encostada no rodapé
      const sp = d.e.specs.slice(0, 3), hs = sp.length ? (q ? 146 : st ? 240 : 188) : 0; let fim = yc - (hs ? hs + 14 : 34);
      const fp = a.preco(M, fim - (q ? 26 : st ? 56 : 36), L, q ? 24 : st ? 44 : 34, { fundo: COR.branco }), hh = fp - y, tw = L * .46;
      // palco que sangra na direita, com o produto saindo dele
      const sx = M + L * .56, sy = y + hh * .06, sh = hh * .94;
      a.placa(sx - 22, sy + 40, W - sx + 60, sh - 20, esc ? COR.verde : COR.lima, [0, 0, 0, 80], 26); a.placa(sx, sy, W - sx + 60, sh, esc ? a.grad(sy, sh, '#C4EC3C', '#9CCB14') : a.grad(sy, sh, '#00AC45', '#007A30'), [90, 0, 0, 60], 26);
      a.produto(M + tw + 14, y - (q ? 6 : 14), W - 30 - M - tw - 14, hh - (q ? 6 : 10), { max: st ? 2 : 1.7 });
      const s = a.caber(d.p.selo, { larg: tw, max: q ? 23 : st ? 32 : 27, min: 18, peso: 700, nl: 1 }), nm = a.caber(d.e.nome, { larg: tw - 44, alt: hh * .46, max: q ? 38 : st ? 56 : 48, min: 25, peso: 900, nl: 5, entre: 1.1 }), hn = nm.h + (q ? 28 : 36);
      const pd = min => a.paragrafo(d.e.desc, { larg: tw, alt: hh - s.h - hn - 40, max: q ? 26 : st ? 36 : 31, min, peso: 500, entre: 1.36, nl: 14 });
      let ds = d.e.desc ? pd(q ? 22 : 26) : { ls: [], h: 0, px: 20, peso: 500, entre: 1 }; if (ds.ls.at(-1)?.endsWith('…')) ds = pd(19);
      if (ds.ls.at(-1)?.endsWith('…')) ds = { ls: [], h: 0, px: 20, peso: 500, entre: 1 };   // nunca corta no meio: o nome já identifica
      let yy = y + Math.max(0, (hh - s.h - hn - ds.h - 34) / 2); yy = a.bloco(s, M, yy, COR.lima) + 12;
      a.placa(M, yy, tw, hn, esc ? COR.verde : COR.lima, [0, 28, 0, 0], 16); a.bloco(nm, M + 22, yy + (hn - nm.h) / 2, esc ? COR.branco : COR.escuro); a.bloco(ds, M, yy + hn + 22, '#E4F1E8');
      if (hs) {
        a.rasgo(fim, COR.lima, 3); const w = L / sp.length;
        sp.forEach(([k, v], i) => {
          const x = M + i * w, ic = q ? 60 : st ? 84 : 76, by = fim + (hs - 6) / 2, c = a.x, tx = x + ic + 18, lw = w - ic - 46; if (i) { c.fillStyle = 'rgba(6,40,22,.28)'; c.fillRect(x - 14, by - hs * .28, 2, hs * .56); }
          c.beginPath(); c.arc(x + ic / 2, by, ic / 2, 0, 7); c.fillStyle = COR.escuro; c.fill(); a.icone(iconeDe(k), x + ic * .23, by - ic * .27, ic * .54, COR.lima, 1.9);
          const uma = (s, op, mn) => { const b = a.caber(s, { ...op, larg: lw, nl: 1, min: mn }); return a.x.measureText(b.ls[0]).width <= lw && !b.ls[0].endsWith('…') ? b : a.caber(s, { ...op, larg: lw, nl: 2 }); };
          const r = uma(k, { max: q ? 21 : st ? 27 : 23, min: 17, peso: 700, entre: 1.1 }, 20), b = uma(v, { max: q ? 36 : st ? 50 : 44, min: 19, peso: 900, entre: 1.05, alt: hs - r.h - 20 }, 30);
          a.bloco(b, tx, a.bloco(r, tx, by - (r.h + b.h) / 2, COR.verde2), COR.escuro);
        });
      }
      a.contato();
    },
  },
];

/* Desenha uma arte completa. larg menor que 1080 gera prévia; dados = {p, e, rep, foto, logo, qr}. */
function desenharArte(canvas, tplId, fmtId, dados, larg) {
  const f = FORMATOS.find(x => x.id === fmtId) || FORMATOS[0], t = TEMPLATES.find(x => x.id === tplId) || TEMPLATES[0], k = (larg || f.w) / f.w;
  canvas.width = Math.round(f.w * k); canvas.height = Math.round(f.h * k);
  const ctx = canvas.getContext('2d'); ctx.scale(k, k);
  const a = new Arte(ctx, f, { ...dados, zonas: [] }); t.desenhar(a); return a.d.zonas;
}
