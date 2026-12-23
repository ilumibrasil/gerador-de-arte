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

  /* Os nomes do banco são abreviados ("CJ INTER SIMPLES 10A 250V~ SLIM"). Aqui só se escrevem as
     abreviações por extenso e se separa o nome em partes, para a arte ter hierarquia:
     linha, produto, dados técnicos e embalagem. Nenhuma informação é acrescentada. */
  const EXTENSO = {
    'CJ': 'Conjunto', 'INTER': 'Interruptor', 'MODULO': 'Módulo', 'MODULOS': 'Módulos', 'EXTENSAO': 'Extensão', 'EXT': 'Extensão',
    'CORDAO': 'Cordão', 'FEMEA': 'Fêmea', 'SAIDA': 'Saída', 'SAIDAS': 'Saídas', 'MOVEL': 'Móvel', 'MOVEIS': 'Móveis', 'MACICO': 'Maciço', 'MACICOS': 'Maciços',
    'ECONOMICA': 'Econômica', 'ECONOMICO': 'Econômico', 'ECON': 'Econômico', 'PCS': 'peças', 'PECAS': 'peças', 'RETANG': 'Retangular',
    'SEPAR': 'Separadas', 'DISJ': 'Disjuntor', 'UNIP': 'Unipolar', 'BIP': 'Bipolar', 'RELE': 'Relé', 'RELES': 'Relés', 'TRES': '3',
    'LUMINARIA': 'Luminária', 'ABRACADEIRA': 'Abraçadeira', 'CONEXAO': 'Conexão', 'ILUMINACAO': 'Iluminação', 'PRESENCA': 'Presença',
    'PROTECAO': 'Proteção', 'FIXACAO': 'Fixação', 'ELETRICA': 'Elétrica', 'ELETRICO': 'Elétrico', 'FUNCAO': 'Função', 'FUNCOES': 'Funções', 'AREA': 'Área',
    'DISTRIBUICAO': 'Distribuição', 'FUSIVEL': 'Fusível', 'DIVISORIA': 'Divisória', 'LAMPADAS': 'Lâmpadas', 'LAMPADA': 'Lâmpada', 'ELETRONICA': 'Eletrônica',
    'ELETRONICO': 'Eletrônico', 'AUTOMATICA': 'Automática', 'AUTOMATICO': 'Automático', 'VENTILACAO': 'Ventilação', 'AUTOFUSAO': 'Autofusão', 'FOTOCELULA': 'Fotocélula',
    'RECEPT': 'Receptáculo', 'RECEPTACULO': 'Receptáculo', 'TELEBRAS': 'Telebrás', 'TENSAO': 'Tensão', 'INTERMEDIARIO': 'Intermediário', 'ARTICUL': 'Articulação',
    'SOBR': 'Sobrepor', 'SOB': 'Sobrepor', 'RED': 'Redondo', 'EMB': 'Embutir', 'DF': 'Dupla Face', 'VIAS': 'Vias', 'QUADRUPLA': 'Quádrupla'
  };
  const SIGLA = /^(USB|HDMI|CFTV|DIN|CDT|LED|LEDS|TV|PVC|PP|NA|I9|T|NEMA\/DIN)$/;
  const COR_SIGLA = { BR: 'branca', PT: 'preta', CZ: 'cinza', VM: 'vermelha', VERM: 'vermelha', AM: 'amarela', AZ: 'azul', VD: 'verde' };
  const LIGACOES = [[/\bQuadro Distribuição/, 'Quadro de Distribuição'], [/\bFiltro Linha/, 'Filtro de Linha'], [/\bProtetor Tomada/, 'Protetor de Tomada'],
    [/\bCaixa (Luz|Passagem)/, 'Caixa de $1'], [/\bSaída Fio/, 'Saída de Fio'], [/\bTomada Antena TV/, 'Tomada para Antena de TV'], [/\bTomada (Telefone|Rede)/, 'Tomada de $1'],
    [/\b(Variador|Controle) (Luz|Ventilação)/, '$1 de $2'], [/\bSensor Presença/, 'Sensor de Presença'], [/\bTeste Tensão/, 'Teste de Tensão'],
    [/\bCanaleta Painel/, 'Canaleta para Painel'], [/\bExtensão Enrolar/, 'Extensão de Enrolar'],
    [/\b([2-9]) Interruptor\b/g, '$1 Interruptores'], [/(\d\/\d+|\b[2-9]|\b\d{2}) Disjuntor\b/, '$1 Disjuntores'], [/\bInterruptores Paralelo\b/, 'Interruptores Paralelos']];
  const corDe = carac => { const m = /(?:^|\n)•?\s*Cor:\s*([^\n]+)/i.exec(carac || ''); return m ? m[1].trim() : ''; };
  const medida = w => w.replace(/(\d)[Xx](?=\d)/g, '$1x').replace(/(\d)(V~|V|W|A|mm|cm|m)(?=$|\/)/g, '$1 $2').replace(/HZ$/, ' Hz');

  function nomear(p) {
    let s = ' ' + String(p.n || '').trim().replace(/^\d{5,}\s+/, '').replace(/PLUG\.T/, 'PLUGUE T').replace(/~(?=[A-Z])/g, '~ ').replace(/250VCA/, '250V~')
      .replace(/ S\/ EMB DF/, ' DF').replace(/ CH (?=\d VIAS)/, ' ').replace(/\s*-\s*(PCT|CX|POTE|SACO)\b/g, ' - $1').replace(/\s+/g, ' ') + ' ';
    let emb = '';
    s = s.replace(/ (?:- )?(PCT|CX|POTE|SACO) (?:C\/ ?)?(\d+)(?: (?:PCS?|PECAS))?(?= )/, (_, t, n) => { emb = { PCT: 'Pacote', CX: 'Caixa', POTE: 'Pote', SACO: 'Saco' }[t] + ' com ' + n + ' peças'; return ''; })
      .replace(/ C\/ ?(\d+) (?:PCS|PECAS)(?= )/, (_, n) => { emb = 'Embalagem com ' + n + ' peças'; return ''; }).replace(/ (\d+) (?:PCS|PECAS)(?= )/, (_, n) => { emb = 'Embalagem com ' + n + ' peças'; return ''; }).replace(/ (IMPORTADO|IMPORT|EC)(?= )/g, '');
    // a linha vai para o seu próprio lugar na arte
    const noNome = / (SLIM|VIVAZ|STYLUS|SAFIRA|I9)(?= )/.exec(s);
    const lin = p.linha ? (/^sobrepor$/i.test(p.linha) ? '' : p.linha) : noNome ? noNome[1].charAt(0) + noNome[1].slice(1).toLowerCase() : '';
    if (lin) s = s.replace(new RegExp(' (ILUMI )?' + lin.split(' ')[0] + '(?= )', 'i'), '').replace(/ STYL(?= )/, '');
    const ficha = corDe(p.carac); let cor = '', temCor = /\b(PRET[AO]|BRANC[AO]|CINZA|AMAREL[AO]|VERMELH[AO]|AZUL)\b/.test(s);
    const amp = new Set(s.match(/(?<= )\d+A(?= )/g)), tec = [], resto = [];
    for (const w of s.trim().split(' ')) {
      if (COR_SIGLA[w]) { cor = ficha || COR_SIGLA[w]; continue; }
      const tecnico = /^2P(\+T)?$/.test(w) || (/^\d+A$/.test(w) && amp.size < 2) || /^[\d/.,]+(V~?|W)(\/\d+W)?$/.test(w) || /^[\d,.]+([Xx]\d+)+(mm)?$/.test(w) || /^[\d,]+(m|mm)$/.test(w)
        || /^\d+["º°]$/.test(w) || /^(BIVOLT|BIV)$/.test(w) || /HZ$/.test(w) || /^\d+W\/\d+W$/.test(w);
      if (tecnico) { const v = /^BIV/.test(w) ? 'Bivolt' : medida(w); if (!tec.includes(v)) tec.push(v); } else resto.push(w);
    }
    if (!cor && ficha && !temCor) cor = ficha;
    let nome = resto.map(w => {
      if (w === 'C/') return 'com'; if (w === 'S/') return 'sem'; if (w === 'P/') return 'para';
      if (EXTENSO[w]) return EXTENSO[w];
      if (/^\d+A$/.test(w)) return medida(w);
      if (/\d/.test(w) || SIGLA.test(w)) return w;
      return w.charAt(0) + w.slice(1).toLowerCase();
    }).join(' ').replace(/\s+-(\s+|$)/g, ' ').replace(/ (De|Em|Para|Com|Sem|E|Ou|Da|Do)(?= )/g, m => m.toLowerCase()).trim();
    LIGACOES.forEach(([de, para]) => { nome = nome.replace(de, para); });
    if (/^Fêmea/.test(nome) && /^plugue f[eê]mea/i.test(p.desc || '')) nome = 'Plugue ' + nome;   // como está na ficha
    if (cor) tec.push('Cor ' + cor.toLowerCase()); if (emb) tec.push(emb);
    return { tit: nome.charAt(0).toUpperCase() + nome.slice(1), tec: tec.join(' · '), linha: lin };
  }

  const frases = t => String(t || '').replace(/\s+/g, ' ').match(/[^.!?]+(?:\.(?=\d)[^.!?]*)*[.!?]?/g)?.map(s => s.trim()).filter(s => s.length > 8) || [];
  const LOGISTICA = /^(dimens|peso l|c[oó]digo de b|embalagem|linha\s*:|produto importado|a ser utilizada|n[uú]mero de fun|n[ºo°] de fun)/i;
  const TECNICO_FRACO = /^(grau de prote[cç][aã]o ip2|ip20|sem |concep|instala[cç][aã]o tipo|com dist[aâ]ncia|de embutir|fixa de|ipx0)/i;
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
    const peso = t => (TECNICO_FRACO.test(t) ? 3 : FORTE.test(t) ? 0 : /^(cor|tamanho)\s*:/i.test(t) ? 4 : /:/.test(t) ? 2 : 1);
    // ordem: pontos fortes, certificação, uso indicado e, por fim, dados técnicos
    const itens = linhas.filter(l => !LOGISTICA.test(l)).map((t, i) => ({ t, w: peso(t) * 100 + i }));
    if (num) itens.push({ t: `Certificação: INMETRO ${num}`, w: .5 });
    if (fAplic[0]) itens.push({ t: 'Indicado para: ' + fAplic[0].replace(/\.$/, ''), w: 99 });
    const dif = itens.sort((a, b) => a.w - b.w).map(x => x.t);
    fDesc.slice(1).filter(f => f.length <= 90).forEach(f => dif.push(f.replace(/\.$/, '')));
    if (dif.length < 2 && fDesc[0]) dif.push(fDesc[0].replace(/\.$/, ''));

    // especificações curtas, para os quadros de destaque
    const specs = [];
    for (const l of linhas) {
      const m = /^([^:]{3,28}):\s*(.{1,20})$/.exec(l);
      if (m && !LOGISTICA.test(l)) specs.push([m[1], m[2].charAt(0).toUpperCase() + m[2].slice(1)]);
    }
    const log = linhas.find(l => /^embalagem de transporte/i.test(l)) || '';
    const cx = (r, n) => { const m = r.exec(log); if (m) specs.push([n, m[1]]); };
    cx(/inner com (\d+ \S+)/i, 'Caixa inner'); cx(/master com (\d+ \S+)/i, 'Caixa master');

    // chamadas: frases do próprio banco; vêm antes as que falam de benefício
    const n = nomear(p), nome = n.tit + (n.linha ? ' ' + n.linha : ''), raiz = norm(n.tit).split(' ')[0];
    const venda = f => (/^ideal/i.test(f) ? 3 : 0) + (/resist|segur|pr[aá]tic|r[aá]pid|agiliz|facilit|organiz|proteg|acabamento|multiplica|garant|sem (precisar|quebrar)|compact/i.test(f) ? 2 : 0)
      - (/^(as? tomadas?|usado|mecanismo|base para)/i.test(f) ? 1 : /^segue o/i.test(f) ? 3 : 0) - (/^vendido|pe[cç]a do item/i.test(f) ? 6 : 0) - (norm(f).startsWith(raiz) ? 3 : 0) - (f.length > 105 ? 1 : 0);   // repetir o nome não vende
    const chamadas = [...fDesc.slice(1), ...fAplic.filter(f => /^(ideal|para)\b/i.test(f)), ...fDesc.slice(0, 1)].map(f => f.replace(/^Função:\s*(.)/, (_, l) => l.toUpperCase())).filter(f => f.length <= 130).map((f, i) => ({ f, v: venda(f) * 10 - i })).sort((x, y) => y.v - x.v).map(x => x.f);
    return {
      c: p.c, nomeBanco: p.n, nome, tit: n.tit, tec: n.tec, selo: n.linha ? 'Linha ' + n.linha : p.familia || '', linha: p.linha || '', familia: p.familia || '', categoria: p.categoria || '',
      desc: fDesc.join(' ') || p.desc || '', chamadas: chamadas.length ? chamadas : [nome], dif: [...new Set(dif)], specs,
      fotos: [foto, ...mais].filter(Boolean).filter((u, i, a) => a.findIndex(x => driveId(x) === driveId(u)) === i),
      _c: norm(p.c), _n: norm(p.n + ' ' + nome + ' ' + n.tec), _b: norm([p.c, p.n, nome, n.tec, p.linha, p.familia, p.categoria].join(' '))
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
        let x0 = w, y0 = h, x1 = 0, y1 = 0, lum = 0, n = 0, pretos = 0;
        for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
          const o = (y * w + i) * 4; if (d[o + 3] < 24) continue;
          if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y;
          const l = .3 * d[o] + .59 * d[o + 1] + .11 * d[o + 2]; lum += l; n++; if (l < 55) pretos++;
        }
        const cantos = [3, (w - 1) * 4 + 3, (h - 1) * w * 4 + 3, (h * w - 1) * 4 + 3];
        const opaca = cantos.every(o => d[o] > 250);
        return { im, sx: x0 / k, sy: y0 / k, sw: (x1 - x0 + 1) / k, sh: (y1 - y0 + 1) / k, escura: opaca || lum / n < 95, mista: !opaca && lum / n >= 95 && pretos / n > .13, opaca };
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
