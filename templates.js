/* Motor de composição e templates.
   Para criar um novo template, acrescente um item em TEMPLATES: {id, nome, resumo, campos, desenhar(a)}.
   A interface, a prévia, a exportação e o histórico passam a incluí-lo sozinhos. */
const COR = { verde: '#009E3E', verde2: '#007A30', escuro: '#062816', escuro2: '#0A3A20', lima: '#B2DE26', branco: '#FFFFFF' };
const FONTE = 'Montserrat, "Segoe UI", Arial, sans-serif';
const FORMATOS = [
  { id: '1080x1350', nome: 'Vertical', uso: 'WhatsApp e feed', w: 1080, h: 1350, topo: 64, base: 0 },
  { id: '1080x1080', nome: 'Quadrado', uso: 'Feed', w: 1080, h: 1080, topo: 52, base: 0 },
  // no Stories, o Instagram cobre o topo e a base com a própria interface
  { id: '1080x1920', nome: 'Stories', uso: 'Status e Stories', w: 1080, h: 1920, topo: 250, base: 250 },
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
    for (const w of String(t).split(/\s+/).filter(Boolean)) {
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
  /* Contorno da tomada padrão brasileiro, usado como moldura do produto. */
  hexagono(cx, cy, w, h, cor) {
    const c = this.x, b = w * .2, r = Math.min(w, h) * .09, p = [[-w / 2 + b, -h / 2], [w / 2 - b, -h / 2], [w / 2, 0], [w / 2 - b, h / 2], [-w / 2 + b, h / 2], [-w / 2, 0]];
    c.beginPath(); c.moveTo(cx, cy - h / 2);
    for (let i = 1; i <= 6; i++) { const a = p[i % 6], q = p[(i + 1) % 6]; c.arcTo(cx + a[0], cy + a[1], cx + q[0], cy + q[1], r); }
    c.closePath(); c.fillStyle = cor; c.fill();
  }
  /* Logotipo oficial, sempre na proporção original. */
  logo(x, y, w, alinh = 'left') {
    const im = this.d.logo; if (!im) return 0; const h = w * im.naturalHeight / im.naturalWidth;
    this.x.drawImage(im, alinh === 'center' ? x - w / 2 : alinh === 'right' ? x - w : x, y, w, h); return h;
  }
  produto(x, y, w, h) {
    const f = this.d.foto, c = this.x;
    if (!f) {
      this.fonte(600, 26); c.fillStyle = 'rgba(255,255,255,.7)'; c.textAlign = 'center';
      c.fillText(this.d.fotoErro ? 'Foto indisponível' : 'Carregando foto oficial…', x + w / 2, y + h / 2); c.textAlign = 'left'; return;
    }
    let iw = w, ih = h;
    if (f.opaca) { const l = Math.min(w, h); this.ret(x + (w - l) / 2, y + (h - l) / 2, l, l, 36, '#fff'); iw = ih = l * .86; }
    const k = Math.min(iw / f.sw, ih / f.sh, 1.5), dw = f.sw * k, dh = f.sh * k, dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
    c.save();
    if (!f.opaca) { c.shadowColor = 'rgba(0,20,8,.5)'; c.shadowBlur = 46 * this.esc(); c.shadowOffsetY = 26 * this.esc(); }
    c.imageSmoothingQuality = 'high'; c.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, dx, dy, dw, dh); c.restore();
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
  extra(x, y, w) { // condição comercial: só existe se o representante escrever
    const e = this.d.e, t = [e.preco, e.extra].filter(Boolean).join('  ·  '); if (!t) return 0;
    const b = this.caber(t, { larg: w - 56, max: 34, min: 22, peso: 700, nl: 2 });
    this.x.beginPath(); this.x.roundRect(x, y, w, b.h + 32, 20); this.x.strokeStyle = COR.lima; this.x.lineWidth = 3; this.x.stroke();
    this.bloco(b, x + w / 2, y + 16, COR.branco, 'center'); return b.h + 32;
  }
  /* Rodapé com o contato. Ocupa a largura toda; o conteúdo respeita a área segura. Devolve o topo. */
  contato(fundo = COR.escuro) {
    const r = this.d.rep, c = this.x, q = this.d.qr, h = 214, y = this.H - this.base - h;
    c.fillStyle = fundo; c.fillRect(0, y, this.W, this.H - y);
    c.fillStyle = COR.lima; c.fillRect(0, y, this.W, 4);
    const lq = q ? 185 : 0, larg = this.W - 2 * M - (q ? lq + 28 : 0), m = larg * .5 - 16;
    const fraco = !r.nome || !r.fone; c.globalAlpha = fraco ? .55 : 1;
    this.bloco(this.caber('Fale com seu representante ILUMI', { larg, max: 27, peso: 600, nl: 1 }), M, y + 28, COR.lima);
    this.bloco(this.caber(r.nome || 'Seu nome aqui', { larg: m, alt: 84, max: 36, min: 24, peso: 800, nl: 2, entre: 1.12 }), M, y + 66, COR.branco);
    const xf = M + larg * .5;
    this.ret(xf, y + 66, larg * .5, 66, 33, COR.verde);
    this.icone('fone', xf + 20, y + 81, 36, COR.branco);
    const bf = this.caber(r.fone || '(00) 00000-0000', { larg: larg * .5 - 88, max: 36, min: 20, peso: 800, nl: 1 });
    this.bloco(bf, xf + 68, y + 66 + (66 - bf.h) / 2, COR.branco);
    this.d.zonas.push({ x: xf, y: y + 66, w: larg * .5, h: 66 });
    const pt = [r.insta && '@' + r.insta.replace(/^@/, ''), r.regiao].filter(Boolean).join('   |   ');
    const info = [r.email, pt].filter(Boolean).join(q ? '\n' : '   |   ');   // com QR Code sobra menos largura: duas linhas
    if (info) this.bloco(this.caber(info, { larg, max: q ? 23 : 27, min: 18, peso: 500, nl: q ? 2 : 1 }), M, y + (q ? 147 : 156), COR.branco);
    c.globalAlpha = 1;
    if (q) {
      const x0 = this.W - M - lq, y0 = y + 16, n = q.getModuleCount(), t = Math.floor(lq / (n + 6)), mg = Math.round((lq - n * t) / 2); this.ret(x0, y0, lq, lq, 16, '#fff'); c.fillStyle = COR.escuro;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) c.fillRect(x0 + mg + j * t, y0 + mg + i * t, t, t);
      this.d.zonas.push({ x: x0, y: y0, w: lq, h: lq });
    }
    return y;
  }
}

const caixaAlta = t => String(t).toUpperCase().replace(/(\d)(MM²|MM|M|KG|K)(?=\W|$)/g, (_, n, u) => n + ({ 'MM²': 'mm²', MM: 'mm', M: 'm', KG: 'kg', K: 'K' })[u]);

const TEMPLATES = [
  {
    id: 'destaque', nome: 'Destaque do produto', resumo: 'A foto em primeiro plano', campos: ['chamada'],
    desenhar(a) {
      const { W, H, topo, d } = a, q = a.id === '1080x1080';
      a.fundo(COR.verde, '#1FC45F', W / 2, H * .52, W * .75);
      const yc = a.contato(), lw = q ? 190 : 220, lh = a.logo(M, topo, lw);
      a.pilula('Ref. ' + d.p.c, W - M, topo + (lh - 50) / 2, { alinh: 'right', px: 24 });
      const tit = a.caber(caixaAlta(d.e.nome), { larg: W - 2 * M, alt: q ? 160 : H * .17, max: q ? 72 : 92, min: 34, peso: 900, nl: 3, eq: true, entre: 1.02 });
      let y = a.bloco(tit, M, topo + lh + (q ? 30 : 46), COR.branco) + (q ? 8 : 16);
      const ch = a.caber(d.e.chamada, { larg: W - 2 * M, max: q ? 28 : 34, min: 22, peso: 500, nl: q ? 2 : 3, eq: true, entre: 1.28 });
      y = a.bloco(ch, M, y, COR.branco) + 20;
      const hc = q ? 72 : 88, yb = yc - (q ? 28 : 44) - hc;
      a.cta('SOLICITE SEU ORÇAMENTO', W / 2 - 330, yb, 660, hc, q ? 32 : 36);
      let fim = yb - 24; const e = a.extra; const tem = d.e.preco || d.e.extra;
      if (tem) { const ht = a.caber([d.e.preco, d.e.extra].filter(Boolean).join('  ·  '), { larg: W - 2 * M - 56, max: 34, min: 22, peso: 700, nl: 2 }).h + 32; e.call(a, M, fim - ht, W - 2 * M); fim -= ht + 20; }
      const hp = fim - y, cy = y + hp / 2;
      a.hexagono(W / 2, cy, W - 2 * M, Math.min(hp * .86, 640), d.foto && d.foto.escura ? '#4FC77C' : COR.verde2);
      a.produto(M + 70, y + 4, W - 2 * M - 140, hp - 18);
    },
  },
  {
    id: 'beneficios', nome: 'Diferenciais e benefícios', resumo: 'Até três motivos para comprar', campos: ['chamada', 'dif'],
    desenhar(a) {
      const { W, H, topo, d } = a, q = a.id === '1080x1080'; let st = a.id === '1080x1920';
      a.fundo(COR.escuro, '#0E5A30', W * .25, H * .5, W * .9);
      const yc = a.contato(COR.verde2), lh = a.logo(W - M, topo, q ? 180 : 210, 'right');
      a.pilula('Ref. ' + d.p.c, M, topo + (lh - 50) / 2, { fundo: COR.verde, cor: COR.branco });
      const tit = a.caber(caixaAlta(d.e.nome), { larg: W - 2 * M, alt: q ? 130 : 200, max: q ? 60 : 74, min: 32, peso: 900, nl: 3, eq: true, entre: 1.04 });
      let y = a.bloco(tit, M, topo + lh + (q ? 26 : 42), COR.branco) + (q ? 10 : 18);
      if (d.e.chamada) y = a.bloco(a.caber(d.e.chamada, { larg: W - 2 * M, max: q ? 25 : 30, min: 22, peso: 500, nl: 2, eq: true, entre: 1.28 }), M, y, '#D5E9DC');
      y += q ? 22 : 34;
      const hc = q ? 78 : 100, yb = yc - (q ? 24 : 40) - hc;
      a.cta('CONHEÇA ESSA SOLUÇÃO.\nSOLICITE SEU ORÇAMENTO', M, yb, W - 2 * M, hc, q ? 28 : 32);
      let fim = yb - (q ? 22 : 34);
      if (d.e.preco || d.e.extra) { const t = [d.e.preco, d.e.extra].filter(Boolean).join('  ·  '), ht = a.caber(t, { larg: W - 2 * M - 56, max: 34, min: 22, peso: 700, nl: 2 }).h + 32; a.extra(M, fim - ht, W - 2 * M); fim -= ht + 20; }
      const its = d.e.dif.slice(0, 3), n = its.length, hh = fim - y; st = st && hh > 760;
      // havendo altura (Stories), foto em cima e benefícios embaixo; senão, lado a lado
      const pw = !n ? W - 2 * M : st ? W - 2 * M : 400, ph = st && n ? hh * .5 : hh;
      a.ret(M, y, pw, ph, 40, COR.verde);
      a.hexagono(M + pw / 2, y + ph / 2, pw * .88, Math.min(ph * .6, pw * .7), d.foto && d.foto.escura ? '#4FC77C' : COR.verde2);
      a.produto(M + 36, y + 32, pw - 72, ph - 72);
      if (!n) return;
      const bx = st ? M : M + pw + 36, bw = W - M - bx, by = st ? y + ph + 28 : y, gap = q ? 14 : 20, bh = ((st ? hh - ph - 28 : hh) - gap * (n - 1)) / n;
      its.forEach((t, i) => {
        const yy = by + i * (bh + gap), ic = Math.min(st ? 110 : 76, bh - 28);
        a.ret(bx, yy, bw, bh, 28, COR.escuro2);
        a.ret(bx + 22, yy + (bh - ic) / 2, ic, ic, 22, COR.lima);
        a.icone(iconeDe(t), bx + 22 + ic * .2, yy + (bh - ic) / 2 + ic * .2, ic * .6, COR.escuro);
        const inteiro = f => { const b = f(20, 24); return b.ls.at(-1).endsWith('…') ? f(17, 12) : b; };   // texto longo: letra um pouco menor em vez de cortar
        const tx = bx + ic + 42, tw = bw - ic - 62, m = /^([^:]{3,30}):\s*(.+)$/.exec(t);
        if (m) {
          const r = a.caber(m[1], { larg: tw, max: 26, min: 18, peso: 600, nl: 1 });
          const v = inteiro((min, folga) => a.paragrafo(m[2].charAt(0).toUpperCase() + m[2].slice(1), { larg: tw, alt: bh - r.h - folga, max: st ? 42 : 36, min, peso: 800, entre: 1.16 }));
          const y0 = yy + (bh - r.h - v.h - 4) / 2; a.bloco(v, tx, a.bloco(r, tx, y0, COR.lima) + 4, COR.branco);
        } else { const v = inteiro((min, folga) => a.caber(t, { larg: tw, alt: bh - folga, max: st ? 38 : 32, min, peso: 700, entre: 1.16 })); a.bloco(v, tx, yy + (bh - v.h) / 2, COR.branco); }
      });
    },
  },
  {
    id: 'comercial', nome: 'Oferta comercial', resumo: 'Ficha completa para enviar ao cliente', campos: ['impacto', 'desc', 'specs'],
    desenhar(a) {
      const { W, H, topo, d } = a, q = a.id === '1080x1080'; let st = a.id === '1080x1920';
      a.fundo(COR.verde, '#15B552', W / 2, 0, W);
      const yc = a.contato(), lh = a.logo(W / 2, topo, q ? 180 : 220, 'center');
      const imp = a.caber(caixaAlta(d.e.impacto), { larg: W - 2 * M, alt: q ? 118 : 190, max: q ? 58 : 84, min: 36, peso: 900, nl: 2, eq: true, entre: 1.04 });
      let y = a.bloco(imp, W / 2, topo + lh + (q ? 18 : 32), COR.branco, 'center') + (q ? 18 : 30);
      const hc = q ? 70 : 92, yb = yc - (q ? 22 : 36) - hc;
      a.cta('SOLICITE SEU ORÇAMENTO', M, yb, W - 2 * M, hc, q ? 34 : 42);
      let fim = yb - (q ? 16 : 26);
      const sp = d.e.specs.slice(0, 3), hs = q ? 92 : 122;
      if (d.e.preco || d.e.extra) { const t = [d.e.preco, d.e.extra].filter(Boolean).join('  ·  '), ht = a.caber(t, { larg: W - 2 * M - 56, max: 34, min: 22, peso: 700, nl: 2 }).h + 32; a.ret(M, fim - ht, W - 2 * M, ht, 20, COR.escuro); a.extra(M, fim - ht, W - 2 * M); fim -= ht + 16; }
      if (sp.length) {
        const g = 20, w = (W - 2 * M - g * (sp.length - 1)) / sp.length; fim -= hs;
        sp.forEach(([k, v], i) => {
          const x = M + i * (w + g); a.ret(x, fim, w, hs, 24, COR.escuro);
          const r = a.caber(k, { larg: w - 32, max: 22, min: 15, peso: 600, nl: 1 }), b = a.caber(v, { larg: w - 32, max: q ? 34 : 42, min: 20, peso: 900, nl: 1 });
          const y0 = fim + (hs - r.h - b.h) / 2; a.bloco(b, x + w / 2, a.bloco(r, x + w / 2, y0, COR.lima, 'center'), COR.branco, 'center');
        });
        fim -= q ? 16 : 22;
      }
      const hh = fim - y; st = st && hh > 760; const esc = d.foto && d.foto.escura;
      a.ret(M, y, W - 2 * M, hh, 40, COR.escuro);
      // havendo altura (Stories), foto sobre o texto; senão, foto à esquerda
      const pw = st ? W - 2 * M - 40 : 430, ph = st ? hh * .56 : hh - 40;
      a.ret(M + 20, y + 20, pw, ph, 28, esc ? '#4FC77C' : COR.verde2);
      a.produto(M + 52, y + 44, pw - 64, ph - 56);
      const tx = st ? M + 44 : M + pw + 56, tw = W - M - 40 - tx, ty = st ? y + ph + 48 : y + 20, th = st ? hh - ph - 76 : hh - 40;
      const px = q ? 20 : 24, hp = px * 2.1, nm = a.caber(d.e.nome, { larg: tw, alt: th * .46, max: q ? 38 : 46, min: 26, peso: 800, nl: 5, entre: 1.1 });
      const ds = a.paragrafo(d.e.desc, { larg: tw, alt: th - hp - nm.h - 40, max: q ? 28 : 34, min: q ? 22 : 25, peso: 500, entre: 1.32, nl: 9 });
      let yy = ty + Math.max(0, (th - hp - nm.h - ds.h - 36) / 2);
      a.pilula('Ref. ' + d.p.c, tx, yy, { px, fundo: COR.lima, cor: COR.escuro, larg: tw }); yy += hp + 18;
      yy = a.bloco(nm, tx, yy, COR.branco) + 18;
      a.bloco(ds, tx, yy, '#D5E9DC');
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
