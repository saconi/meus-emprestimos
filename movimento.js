// Movimento comum às três páginas: menu, entrada ao rolar, desenho de cédula e botão de pausar.
const raiz = document.documentElement;
const calmo = matchMedia('(prefers-reduced-motion:reduce)');
const guardar = v => { try { localStorage.setItem('animacoes', v); } catch {} };
const guardado = () => { try { return localStorage.getItem('animacoes'); } catch { return null; } };
// Vale a escolha feita no site; sem escolha, vale a preferência do aparelho.
let parado = guardado() ? guardado() === 'paradas' : calmo.matches;
raiz.classList.add('js');
raiz.classList.toggle('parado', parado);

{
  // Menu do celular
  const menu = document.getElementById('menu'), links = document.getElementById('links');
  if (menu) {
    const abrir = v => { links.classList.toggle('aberto', v); menu.setAttribute('aria-expanded', v); };
    menu.addEventListener('click', () => abrir(menu.getAttribute('aria-expanded') !== 'true'));
    links.addEventListener('click', () => abrir(false));
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && links.classList.contains('aberto')) { abrir(false); menu.focus(); }
    });
  }

  // Entrada ao rolar (uma vez) e animações contínuas (só enquanto aparecem)
  const entrada = new IntersectionObserver(l => l.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    e.target.dispatchEvent(new Event('visto'));
    entrada.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.sobe').forEach(e => entrada.observe(e));
  const vida = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('vivo', e.isIntersecting)));
  document.querySelectorAll('[data-vivo]').forEach(e => vida.observe(e));

  // Desenho de cédula: linhas finas trançadas, como as do papel-moeda.
  // Cada anel é desenhado uma vez só; quem se mexe é o CSS, girando os anéis em sentidos opostos.
  const VERDE = '95,208,138', OURO = '247,205,87';
  // [raio, altura da onda, ondas, ondas da segunda trança, cor, segundos por volta, sentido]
  const aneis = [
    [1, .13, 12, 5, VERDE, 150, 1], [1, .11, 10, 4, VERDE, 190, -1],
    [.66, .11, 9, 4, OURO, 120, -1], [.66, .1, 11, 3, OURO, 160, 1], [.36, .1, 7, 3, VERDE, 90, 1],
  ];
  const desenhar = caixa => {
    const l = caixa.clientWidth, a = caixa.clientHeight, base = Math.min(Math.max(l, 620), a * 1.5) * caixa.dataset.raio;
    if (caixa._base && Math.abs(base / caixa._base - 1) < .08) return;
    caixa._base = base;
    const d = Math.min(devicePixelRatio || 1, 1.5), fios = l < 700 ? 9 : 13;
    caixa.replaceChildren(...aneis.map(([k, onda, n, m, cor, volta, s]) => {
      const tela = document.createElement('canvas'), c = tela.getContext('2d'), lado = Math.ceil(base * (k + onda * 1.4) * 2) + 4;
      tela.width = tela.height = lado * d;
      tela.style.cssText = `width:${lado}px;height:${lado}px;margin:${-lado / 2}px;left:${caixa.dataset.x * 100}%;top:${caixa.dataset.y * 100}%;animation-duration:${volta}s;animation-direction:${s > 0 ? 'normal' : 'reverse'}`;
      c.setTransform(d, 0, 0, d, lado * d / 2, lado * d / 2);
      for (let f = 0; f < fios; f++) {
        const fase = f / fios * Math.PI * 2;
        c.strokeStyle = `rgba(${cor},${.14 + .13 * Math.sin(fase) ** 2})`;
        c.beginPath();
        for (let i = 0; i <= 360; i++) {
          const g = i / 360 * Math.PI * 2;
          const r = base * (k + onda * Math.sin(n * g + fase) * Math.cos(m * g) + onda * .4 * Math.sin(fase * 2));
          c.lineTo(Math.cos(g) * r, Math.sin(g) * r);
        }
        c.stroke();
      }
      return tela;
    }));
  };
  const tamanho = new ResizeObserver(l => l.forEach(e => desenhar(e.target)));
  document.querySelectorAll('.cedula').forEach(e => tamanho.observe(e));

  // Pausar animações
  const botao = document.getElementById('pausar'), convite = document.getElementById('convite');
  const rotulos = () => {
    botao.textContent = parado ? 'Ligar animações' : 'Pausar animações';
    if (convite) convite.hidden = !(parado && calmo.matches);
  };
  const mudar = v => {
    parado = v;
    raiz.classList.toggle('parado', v);
    rotulos();
    dispatchEvent(new Event('animacoes'));
  };
  botao.addEventListener('click', () => { mudar(!parado); guardar(parado ? 'paradas' : 'ligadas'); });
  convite?.querySelector('button').addEventListener('click', () => { mudar(false); guardar('ligadas'); });
  calmo.addEventListener('change', () => { if (!guardado()) mudar(calmo.matches); });
  rotulos();
}
