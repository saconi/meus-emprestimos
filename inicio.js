// Página inicial. Usa `parado`, definido em movimento.js.
{
  const $ = id => document.getElementById(id);
  const real = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // Conta um valor (em centavos) até o destino
  const contar = (el, para, ms = 600) => {
    const de = el._v ?? para, inicio = performance.now();
    cancelAnimationFrame(el._q);
    el._v = para;
    if (parado || de === para) { el.textContent = real(para); return; }
    const passo = t => {
      const k = Math.min(1, Math.max(0, (t - inicio) / ms)), v = de + (para - de) * (1 - (1 - k) ** 4);
      el._v = k < 1 ? Math.round(v) : para;
      el.textContent = real(el._v);
      if (k < 1) el._q = requestAnimationFrame(passo);
    };
    el._q = requestAnimationFrame(passo);
  };

  // Passeio pelas telas
  const telas = [
    ['inicio', 'Início', 'Quem eu cobro hoje?', 'A agenda junta quem está atrasado, quem vence hoje e quem vence nos próximos 7 dias. No topo ficam o total a receber, o valor em atraso e o lucro do mês.'],
    ['emprestimos', 'Empréstimos', 'Como está cada empréstimo?', 'Clique em um da lista e o resumo abre ao lado: saldo, próximo vencimento, multa e o botão para receber.'],
    ['clientes', 'Clientes', 'Quanto cada pessoa me deve?', 'Telefone, documento, observações e o saldo devedor de cada cliente. A busca acha pelo nome, telefone ou CPF.'],
    ['recebimentos', 'Recebimentos', 'O que já entrou?', 'Todos os pagamentos do período, separando o seu dinheiro que voltou do que é lucro.'],
    ['relatorios', 'Relatórios', 'Quanto eu ganhei?', 'O lucro mês a mês em gráfico e tabela, com o total emprestado e recebido no ano.'],
  ];
  const abas = $('abas'), pilha = $('pilha'), trilho = $('trilho');
  abas.innerHTML = telas.map(([k, nome, t, d]) => `<button type="button" role="tab" id="aba-${k}" aria-controls="painel"><span class="nome-aba">${nome}</span><span class="perg">${t}</span><span class="desc"><span>${d}</span></span></button>`).join('');
  pilha.innerHTML = telas.map(([k, nome]) => `<div>${['claro', 'escuro'].map(c => `<img src="imagens/${c}-${k}.png" width="2070" height="1260" loading="lazy" decoding="async" alt="${c === 'claro' ? `Tela ${nome} do programa` : ''}">`).join('')}</div>`).join('');
  let atual = -1;
  const mostrar = i => {
    if (i === atual) return;
    atual = i;
    const [k, , t, d] = telas[i];
    [...pilha.children].forEach((e, j) => e.classList.toggle('on', j === i));
    [...abas.children].forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; });
    $('leg-t').textContent = t;
    $('leg-d').textContent = d;
    $('painel').setAttribute('aria-labelledby', 'aba-' + k);
  };
  mostrar(0);
  // Em telas grandes a seção fica presa e a rolagem troca as telas.
  const folga = () => trilho.offsetHeight - innerHeight;
  const presa = () => getComputedStyle($('fixo')).position === 'sticky';
  const ir = i => {
    if (presa()) scrollTo({ top: trilho.getBoundingClientRect().top + scrollY + folga() * (i + .5) / telas.length, behavior: parado ? 'auto' : 'smooth' });
    else mostrar(i);
  };
  abas.addEventListener('click', e => {
    const i = [...abas.children].indexOf(e.target.closest('button'));
    if (i >= 0) ir(i);
  });
  abas.addEventListener('keydown', e => {
    const p = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!p) return;
    e.preventDefault();
    const i = ([...abas.children].indexOf(document.activeElement) + p + telas.length) % telas.length;
    abas.children[i].focus({ preventScroll: true });
    ir(i);
  });
  const temas = document.querySelectorAll('[data-tema]');
  const trocarTema = t => {
    pilha.classList.toggle('noite', t === 'escuro');
    temas.forEach(x => x.setAttribute('aria-pressed', x.dataset.tema === t));
  };
  temas.forEach(b => b.addEventListener('click', () => trocarTema(b.dataset.tema)));
  // No celular a foto é mais larga que a tela: começa depois da barra lateral do programa.
  $('rolo').scrollLeft = pilha.clientWidth * .15;

  // Rolagem: capa em 3D, passeio e moldura
  const cena = $('cena'), moldura = $('moldura');
  // Cada valor desliza até o alvo em vez de pular, no mesmo ritmo em telas de 60 ou 120 quadros por segundo.
  const suaves = {}, alvo = (el, nome, v) => {
    const s = suaves[nome] ??= { el, v };
    s.alvo = v;
    if (parado) s.v = v;
    if (!deslizando) { deslizando = true; antes = performance.now(); requestAnimationFrame(deslizar); }
  };
  let deslizando = false, antes = 0;
  const deslizar = t => {
    const k = 1 - Math.exp(-Math.min(50, Math.max(0, t - antes)) / 110);
    antes = t;
    let falta = false;
    for (const nome in suaves) {
      const s = suaves[nome];
      if (s.v === s.posto && s.v === s.alvo) continue;
      s.v += (s.alvo - s.v) * k;
      if (Math.abs(s.alvo - s.v) < .001) s.v = s.alvo; else falta = true;
      s.el.style.setProperty(nome, s.v.toFixed(4));
      s.posto = s.v;
    }
    if (falta) requestAnimationFrame(deslizar); else deslizando = false;
  };
  let marcado = false;
  const rolar = () => {
    marcado = false;
    alvo(cena, '--s', parado ? 0 : Math.min(1, scrollY / (innerHeight * .7)));
    if (presa()) {
      const p = -trilho.getBoundingClientRect().top / folga();
      if (p > -.3 && p < 1.3) mostrar(Math.min(telas.length - 1, Math.max(0, Math.floor(p * telas.length))));
    }
    const y = moldura.getBoundingClientRect().top;
    alvo(moldura, '--r', parado ? 1 : Math.min(1, Math.max(0, (innerHeight - y) / (innerHeight * .75))));
  };
  const pedir = () => { if (!marcado) { marcado = true; requestAnimationFrame(rolar); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  rolar();
  if (matchMedia('(hover:hover)').matches) $('topo').addEventListener('pointermove', e => {
    if (parado) return;
    alvo(cena, '--mx', e.clientX / innerWidth * 2 - 1);
    alvo(cena, '--my', e.clientY / innerHeight * 2 - 1);
  });

  // Marca no menu a parte da página que está na tela
  const itens = [...document.querySelectorAll('#links a')];
  const onde = new IntersectionObserver(l => l.forEach(e => {
    const a = itens.find(x => x.hash === '#' + e.target.id);
    a.classList.toggle('aqui', e.isIntersecting);
  }), { rootMargin: '-45% 0px -54% 0px' });
  itens.forEach(a => onde.observe(document.querySelector(a.hash)));

  // Demonstração: recebe no celular e aparece no computador
  const demo = $('demo'), [fone, pc] = demo.querySelectorAll('.ap');
  const ANTES = 404000, DEPOIS = 300000;
  const totais = [fone, pc].map(a => a.querySelector('.tot b'));
  totais.forEach(t => { t._v = ANTES; });
  const cenas = [
    [1800, () => { [fone, pc].forEach(a => a.classList.remove('pago')); totais.forEach(t => contar(t, ANTES, 400)); }],
    [650],
    [900, () => { fone.classList.add('pago'); contar(totais[0], DEPOIS); }],
    [1500],
    [3400, () => { pc.classList.add('pago'); contar(totais[1], DEPOIS); }],
  ];
  let relogio = 0, passo = 0, naTela = false;
  const andar = () => {
    demo.dataset.p = passo;
    cenas[passo][1]?.();
    const espera = cenas[passo][0];
    passo = (passo + 1) % cenas.length;
    relogio = setTimeout(andar, espera);
  };
  const ligar = () => {
    clearTimeout(relogio);
    if (parado) { // parado, mostra o resultado final
      demo.dataset.p = 4;
      [fone, pc].forEach(a => a.classList.add('pago'));
      totais.forEach(t => contar(t, DEPOIS));
    } else if (naTela) { passo = 0; andar(); }
  };
  const olho = new IntersectionObserver(l => { naTela = l[0].isIntersecting; ligar(); }, { threshold: .35 });
  olho.observe(demo);
  addEventListener('animacoes', () => { ligar(); rolar(); });

  // Multa contando os dias
  const multa = $('multa');
  multa.closest('li').addEventListener('visto', () => {
    if (parado) return;
    let d = 0;
    const t = setInterval(() => {
      d++;
      multa.textContent = `${d} ${d === 1 ? 'dia' : 'dias'} × R$ 10,00 = ${real(d * 1000)}`;
      if (d === 15) clearInterval(t);
    }, 85);
  });

  // Calculadora: em centavos e centésimos de %, com os mesmos arredondamentos do programa.
  const ler = t => {
    t = t.trim().replace(/\s|R\$|%/g, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^\d+(\.\d*)?$/.test(t) ? Math.round(Number(t) * 100) : NaN;
  };
  const juros = (p, taxa, n) => Math.round(p * taxa * n / 10000);
  const vence = i => {
    const h = new Date(), d = new Date(h.getFullYear(), h.getMonth() + i, 1);
    d.setDate(Math.min(h.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return d.toLocaleDateString('pt-BR');
  };
  const LINHAS = 6;
  let falar = 0, desenhadas = '';
  const calcular = () => {
    const mensal = document.querySelector('[name=modo]:checked').value === 'mensal';
    const p = ler($('valor').value), taxa = ler($('taxa').value), n = /^\d+$/.test($('n').value.trim()) ? Number($('n').value) : NaN;
    $('bloco-n').hidden = mensal;
    $('menos').disabled = n <= 1;
    $('soma').disabled = n >= 60;
    const erro = !(p > 0 && p <= 1e9) ? 'Digite um valor entre R$ 0,01 e R$ 10 milhões.'
      : !(taxa >= 0 && taxa <= 10000) ? 'Digite juros entre 0% e 100%.'
      : !mensal && !(n >= 1 && n <= 60) ? 'Digite de 1 a 60 parcelas.' : '';
    $('erro').textContent = erro;
    document.querySelector('.conta').classList.toggle('parada', !!erro);
    clearTimeout(falar);
    if (erro) return;
    const j = juros(p, taxa, mensal ? 1 : n);
    let linhas, principal;
    if (mensal) {
      principal = j;
      $('r-rot').textContent = 'Juros por mês';
      $('r-frase').textContent = `todo mês, até o cliente devolver os ${real(p)}`;
      $('r-jr').textContent = 'de juros por mês';
      linhas = [1, 2, 3].map(i => [i, j]);
      $('mais').textContent = 'Se ele devolver uma parte, os juros dos meses seguintes diminuem.';
    } else {
      const total = p + j, base = Math.floor(total / n), ultima = total - base * (n - 1);
      principal = total;
      $('r-rot').textContent = 'Total a receber';
      $('r-frase').textContent = n === 1 ? 'em uma vez, daqui a um mês' : `${n} parcelas de ${real(base)}` + (ultima === base ? '' : ` (a última de ${real(ultima)})`);
      $('r-jr').textContent = 'de juros';
      linhas = Array.from({ length: Math.min(n, LINHAS) }, (_, i) => [i + 1, i + 1 === n ? ultima : base]);
      $('mais').textContent = n > LINHAS ? `E mais ${n - LINHAS} até ${vence(n)}.` : '';
    }
    const meses = mensal ? 1 : n;
    $('como').textContent = `${real(p)} × ${(taxa / 100).toLocaleString('pt-BR')}% × ${meses} ${meses === 1 ? 'mês' : 'meses'} = ${real(j)}`;
    // Valores muito longos diminuem para caber numa linha
    $('r-total').style.fontSize = real(principal).length > 13 ? 'clamp(28px,3.7vw,50px)' : '';
    contar($('r-total'), principal, 450);
    contar($('r-p'), p, 450);
    contar($('r-j'), j, 450);
    $('b-p').style.flexGrow = p;
    $('b-j').style.flexGrow = j;
    $('b-j').hidden = !j;
    const forma = mensal + '/' + linhas.length;
    $('lista').innerHTML = linhas.map(([i, v]) => `<li style="--i:${i}${forma === desenhadas ? ';animation:none' : ''}"><span>${mensal ? 'Mês ' + i : i + 'ª parcela'}, ${vence(i)}</span><b>${real(v)}</b></li>`).join('');
    desenhadas = forma;
    falar = setTimeout(() => { $('fala').textContent = `${$('r-rot').textContent}: ${real(principal)}, ${$('r-frase').textContent}`; }, 700);
  };
  $('form').addEventListener('input', calcular);
  $('form').addEventListener('submit', e => e.preventDefault());
  $('valor').addEventListener('blur', () => {
    const v = ler($('valor').value);
    if (v > 0) $('valor').value = (v / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  });
  const mudar = d => { $('n').value = Math.min(60, Math.max(1, (parseInt($('n').value, 10) || 1) + d)); calcular(); };
  $('menos').addEventListener('click', () => mudar(-1));
  $('soma').addEventListener('click', () => mudar(1));
  calcular();

  // Instalação: mostra o sistema de quem está visitando
  const sistemas = document.querySelectorAll('[data-sis]');
  const sistema = s => {
    sistemas.forEach(b => b.setAttribute('aria-pressed', b.dataset.sis === s));
    ['windows', 'android'].forEach(x => { $('sis-' + x).hidden = x !== s; });
  };
  sistemas.forEach(b => b.addEventListener('click', () => sistema(b.dataset.sis)));
  $('sistemas').hidden = false;
  sistema(/Android/i.test(navigator.userAgent) ? 'android' : 'windows');

  // Total real de downloads (Windows e Android), contado pelo GitHub. A partir de MINIMO, entra no lugar do aviso de novidade.
  const MINIMO = 30;
  fetch('https://api.github.com/repos/saconi/meus-emprestimos/releases?per_page=100')
    .then(r => r.ok ? r.json() : [])
    .then(versoes => {
      const total = versoes.flatMap(v => v.assets).filter(a => /\.(exe|apk)$/.test(a.name)).reduce((n, a) => n + a.download_count, 0);
      if (total >= MINIMO) $('baixados').textContent = total.toLocaleString('pt-BR') + ' downloads';
    })
    .catch(() => {});

  document.querySelectorAll('[data-pix]').forEach(b => b.addEventListener('click', async () => {
    const aviso = $(b.dataset.pix);
    try {
      await navigator.clipboard.writeText('6f8ff83b-ae0a-40cc-9b0c-b28016c027b9');
      aviso.textContent = 'Chave copiada. Cole no aplicativo do seu banco.';
    } catch { aviso.textContent = 'Não deu para copiar. Selecione a chave acima e copie.'; }
  }));
  $('mandar').addEventListener('click', async e => {
    const botao = e.currentTarget, url = location.href.split('#')[0];
    try {
      if (navigator.share) await navigator.share({ title: 'Meus Empréstimos', url });
      else { await navigator.clipboard.writeText(url); botao.textContent = 'Link copiado'; }
    } catch (x) { if (x.name !== 'AbortError') botao.textContent = 'Copie do navegador'; }
  });
}
