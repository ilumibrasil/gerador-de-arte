/* Leitura do BANCO DE PRODUTOS. Nada é cadastrado aqui: o gerador lê o index.html do banco
   (bloco window.__BP_GZ) toda vez que abre e só guarda uma cópia temporária no aparelho
   para abrir rápido e funcionar com internet ruim. */
const Banco = (() => {
  const CACHE = 'ilumi-gerador-banco-v1';
  let produtos = [], porCodigo = new Map(), atualizadoEm = '';

  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const driveId = u => { const m = /[?&]id=([\w-]+)/.exec(u || '') || /\/d\/([\w-]+)/.exec(u || ''); return m ? m[1] : null; };
  const fotoUrl = (u, px) => { const id = driveId(u); return id ? `https://lh3.googleusercontent.com/d/${id}=w${px}-rp` : u; };

  async function abrir(b64) {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const txt = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return JSON.parse(txt);
  }

  /* Os nomes do banco são abreviados ("CJ INTER SIMPLES 10A C/ PLACA BR"). Aqui só se escrevem
     as abreviações por extenso; nenhuma informação é acrescentada. */
  const EXTENSO = {
    'CJ': 'Conjunto', 'INTER': 'Interruptor', 'C/': 'com', 'S/': 'sem', 'P/': 'para', 'MODULO': 'Módulo', 'EXTENSAO': 'Extensão',
    'CORDAO': 'Cordão', 'FEMEA': 'Fêmea', 'SAIDA': 'Saída', 'SAIDAS': 'Saídas', 'MOVEL': 'Móvel', 'MACICO': 'Maciço', 'MACICOS': 'Maciços',
    'ECONOMICA': 'Econômica', 'ECONOMICO': 'Econômico', 'PCS': 'peças', 'PCT': 'pacote', 'PECAS': 'Peças', 'RETANG': 'Retangular',
    'SEPAR': 'Separadas', 'STYL': 'Stylus', 'DISJ': 'Disjuntor', 'UNIP': 'Unipolar', 'BIV': 'Bivolt', 'RELE': 'Relé', 'RELES': 'Relés', 'TRES': 'Três',
    'LUMINARIA': 'Luminária', 'ABRACADEIRA': 'Abraçadeira', 'CONEXAO': 'Conexão', 'ILUMINACAO': 'Iluminação', 'PRESENCA': 'Presença',
    'PROTECAO': 'Proteção', 'FIXACAO': 'Fixação', 'ELETRICA': 'Elétrica', 'ELETRICO': 'Elétrico', 'FUNCAO': 'Função', 'FUNCOES': 'Funções', 'AREA': 'Área'
  };
  const corDe = carac => { const m = /(?:^|\n)•?\s*Cor:\s*([^\n]+)/i.exec(carac || ''); return m ? m[1].trim() : ''; };
  function nomePorExtenso(p) {
    const cor = corDe(p.carac);
    const t = String(p.n || '').trim().split(/\s+/).map((w, i, a) => {
      if ((i === a.length - 1 || a[i + 1] === '-') && cor && /^(BR|PT|CZ)$/.test(w)) return 'cor ' + cor.toLowerCase();   // cor como está na ficha
      if (/^C\/\d+$/.test(w)) return 'com ' + w.slice(2);
      if (EXTENSO[w]) return EXTENSO[w];
      if (/\d/.test(w) || w.length <= 2 || /^(USB|HDMI|CFTV|DIN|CDT|LED|LEDS|RJ|TV|PVC|ILUMI|NEMA\/DIN)$/.test(w)) return w;
      return w.charAt(0) + w.slice(1).toLowerCase();
    }).join(' ').replace(/\s+-\s+/g, ', ').replace(/ (De|Em|Para|Com|Sem|E|Ou|Da|Do) /g, m => m.toLowerCase());
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  const frases = t => String(t || '').replace(/\s+/g, ' ').match(/[^.!?]+(?:\.(?=\d)[^.!?]*)*[.!?]?/g)?.map(s => s.trim()).filter(s => s.length > 8) || [];
  const LOGISTICA = /^(dimens|peso l|c[oó]digo de b|embalagem|linha\s*:|produto importado|a ser utilizada|n[uú]mero de fun|n[ºo°] de fun)/i;
  const TECNICO_FRACO = /^(sem |concep|instala[cç][aã]o tipo|com dist[aâ]ncia|de embutir|fixa de|ipx0)/i;
  const FORTE = /(monobloco|facilit|prote[cç]|ip\d\d|uv|contato terra|bivolt|maci[cç]o|divis[oó]ria|dupla face|porcelana|lat[aã]o|incluso|flamab|rohs|desmont|separad|r[aá]pida)/i;

  function certificado(c) {
    if (!c || !c.url || !c.num) return null;
    const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(c.val || '');
    if (!m || new Date(+m[3], m[2] - 1, +m[1], 23, 59) < new Date()) return null;   // sem validade ou vencido: não se divulga
    return c.num;
  }

  function preparar(p, foto, mais, cert) {
    const linhas = String(p.carac || '').split('\n').map(l => l.replace(/^[•\-\s]+/, '').trim()).filter(Boolean);
    const num = certificado(cert);
    // frases sobre certificação só saem do registro de certificados, que tem validade
    const fDesc = frases(p.desc).filter(f => !/certific|T[ÜU]V|validade/i.test(f));
    const fAplic = frases(p.aplic);
    const peso = t => (FORTE.test(t) ? 0 : TECNICO_FRACO.test(t) ? 3 : /:/.test(t) ? 2 : 1);
    // ordem: pontos fortes, certificação, uso indicado e, por fim, dados técnicos
    const itens = linhas.filter(l => !LOGISTICA.test(l)).map((t, i) => ({ t, w: peso(t) * 100 + i }));
    if (num) itens.push({ t: `Produto certificado INMETRO (${num})`, w: .5 });
    if (fAplic[0]) itens.push({ t: 'Indicado para: ' + fAplic[0].replace(/\.$/, ''), w: 99 });
    const dif = itens.sort((a, b) => a.w - b.w).map(x => x.t);
    fDesc.slice(1).filter(f => f.length <= 90).forEach(f => dif.push(f.replace(/\.$/, '')));
    if (dif.length < 3 && fDesc[0]) dif.push(fDesc[0].replace(/\.$/, ''));

    // especificações curtas, para os quadros de destaque
    const specs = [];
    for (const l of linhas) {
      const m = /^([^:]{3,28}):\s*(.{1,20})$/.exec(l);
      if (m && !LOGISTICA.test(l)) specs.push([m[1], m[2].charAt(0).toUpperCase() + m[2].slice(1)]);
    }
    const log = linhas.find(l => /^embalagem de transporte/i.test(l)) || '';
    const cx = (r, n) => { const m = r.exec(log); if (m) specs.push([n, m[1]]); };
    cx(/inner com (\d+ \S+)/i, 'Caixa inner'); cx(/master com (\d+ \S+)/i, 'Caixa master');

    // chamadas: frases do próprio banco, as de benefício primeiro
    const chamadas = [...fAplic.filter(f => /^ideal/i.test(f)), ...fDesc.slice(1), ...fAplic.filter(f => !/^ideal/i.test(f) && /para/i.test(f)), ...fDesc.slice(0, 1)].filter(f => f.length <= 130);
    const nome = nomePorExtenso(p);
    return {
      c: p.c, nomeBanco: p.n, nome, linha: p.linha || '', familia: p.familia || '', categoria: p.categoria || '',
      desc: fDesc.join(' ') || p.desc || '', chamadas: chamadas.length ? chamadas : [nome], dif: [...new Set(dif)], specs,
      fotos: [foto, ...mais].filter(Boolean).filter((u, i, a) => a.findIndex(x => driveId(x) === driveId(u)) === i),
      _c: norm(p.c), _n: norm(p.n + ' ' + nome), _b: norm([p.c, p.n, nome, p.linha, p.familia, p.categoria].join(' '))
    };
  }

  function montar(D) {
    const foto = new Map((D.imagens || []).map(i => [i.c, i.url]));
    const cert = new Map((D.certificados || []).map(i => [i.c, i]));
    // mesma regra do banco: só produtos ativos e com foto oficial aparecem
    produtos = (D.produtos || [])
      .filter(p => !(p.situacao && /descontinu|inativ|fora de linha/i.test(p.situacao)) && (foto.get(p.c) || p.i))
      .map(p => preparar(p, foto.get(p.c) || p.i, (D.imgMais || {})[p.c] || [], cert.get(p.c)));
    porCodigo = new Map(produtos.map(p => [p.c, p]));
    atualizadoEm = (D.meta || {}).atualizadoEm || '';
  }

  async function doServidor() {
    const r = await fetch(CONFIG.BANCO_URL, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const m = /__BP_GZ\s*=\s*"([^"]+)"/.exec(await r.text());
    if (!m) throw new Error('formato');
    return m[1];
  }

  /* Abre com a cópia do aparelho, se houver, e confere o servidor em seguida. */
  async function carregar(aoMudar) {
    let local = null;
    try { local = localStorage.getItem(CACHE); } catch {}
    if (local) { try { montar(await abrir(local)); aoMudar('local'); } catch { local = null; produtos = []; } }
    try {
      const novo = await doServidor();
      if (novo !== local) {
        montar(await abrir(novo));
        try { localStorage.setItem(CACHE, novo); } catch {}
      }
      aoMudar(novo !== local && local ? 'atualizado' : 'online');
    } catch (e) { aoMudar(produtos.length ? 'offline' : 'erro', e); }
  }

  function buscar(q, linha) {
    const ts = norm(q).split(/\s+/).filter(Boolean), q1 = ts.join(' ');
    const out = [];
    for (const p of produtos) {
      if (linha && (p.linha || p.familia) !== linha) continue;
      if (!ts.every(t => p._b.includes(t))) continue;
      out.push([p._c === q1 ? 0 : q1 && p._c.startsWith(q1) ? 1 : ts.every(t => p._n.includes(t)) ? 2 : 3, p]);
    }
    return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }

  const grupos = () => {
    const m = new Map();
    for (const p of produtos) { const k = p.linha || p.familia; if (k) m.set(k, (m.get(k) || 0) + 1); }
    return [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  };

  /* Foto oficial pronta para o canvas: recorta as sobras transparentes e mede a luminosidade,
     para o template escolher um fundo que dê contraste. */
  const fotos = new Map();
  function carregarImg(src) {
    return new Promise((ok, erro) => {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer';
      im.onload = () => ok(im); im.onerror = () => erro(new Error('foto')); im.src = src;
    });
  }
  function foto(url) {
    if (!fotos.has(url)) {
      const pr = (async () => {
        let im;
        try { im = await carregarImg(fotoUrl(url, CONFIG.FOTO_PX)); }
        catch { await new Promise(r => setTimeout(r, 900)); im = await carregarImg(fotoUrl(url, 1200)); }
        const k = Math.min(1, 240 / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
        const d = x.getImageData(0, 0, w, h).data;
        let x0 = w, y0 = h, x1 = 0, y1 = 0, lum = 0, n = 0;
        for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
          const o = (y * w + i) * 4; if (d[o + 3] < 24) continue;
          if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y;
          lum += .3 * d[o] + .59 * d[o + 1] + .11 * d[o + 2]; n++;
        }
        const cantos = [3, (w - 1) * 4 + 3, (h - 1) * w * 4 + 3, (h * w - 1) * 4 + 3];
        const opaca = cantos.every(o => d[o] > 250);
        return { im, sx: x0 / k, sy: y0 / k, sw: (x1 - x0 + 1) / k, sh: (y1 - y0 + 1) / k, escura: !opaca && lum / n < 95, opaca };
      })();
      pr.catch(() => fotos.delete(url));
      fotos.set(url, pr);
      if (fotos.size > 12) fotos.delete(fotos.keys().next().value);
    }
    return fotos.get(url);
  }

  /* Miniatura leve. O Google troca a transparência de algumas fotos por preto quando reduz muito;
     nesses casos (canto preto e opaco) usa-se uma versão maior, que vem correta. */
  const pix = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function mini(url, alt = '') {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer'; im.loading = 'lazy'; im.decoding = 'async'; im.alt = alt;
    im.onload = () => {
      im.onload = null; pix.canvas.width = pix.canvas.height = 1; pix.drawImage(im, 1, 1, 1, 1, 0, 0, 1, 1);
      const [r, g, b, a] = pix.getImageData(0, 0, 1, 1).data; if (a > 250 && r + g + b < 12) im.src = fotoUrl(url, 800);
    };
    im.src = fotoUrl(url, CONFIG.MINI_PX); return im;
  }

  return { carregar, mini, frases, buscar, grupos, foto, fotoUrl, get: c => porCodigo.get(c), todos: () => produtos, atualizadoEm: () => atualizadoEm };
})();
