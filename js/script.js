/* =========================================================
   FELP — interações
   ========================================================= */
const body = document.body;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ---------- ENTRADA DO HERO (nome sobe, imagem aproxima) ---------- */
setTimeout(() => body.classList.add('is-loaded'), 50);


/* ---------- MENU EM TELA CHEIA ---------- */
const toggle = document.querySelector('.menu-toggle');
const toggleLabel = document.querySelector('.menu-toggle-label');
const menu = document.querySelector('#menu');

function setMenu(open) {
  body.classList.toggle('menu-open', open);
  body.classList.toggle('is-locked', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggleLabel.textContent = open ? toggleLabel.dataset.close : toggleLabel.dataset.open;
  if (open) menu.querySelector('a').focus({ preventScroll: true });
}

toggle.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));

// Qualquer link do menu ou do cabeçalho (Felp, Ouvir agora) fecha o menu antes de navegar
document.querySelectorAll('#menu a, .site-header a').forEach(link => {
  link.addEventListener('click', () => {
    if (body.classList.contains('menu-open')) setMenu(false);
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && body.classList.contains('menu-open')) {
    setMenu(false);
    toggle.focus();
  }
});


/* ---------- CABEÇALHO: fundo ao rolar e some ao descer ---------- */
const header = document.querySelector('.site-header');
let lastY = window.scrollY;

function onScrollHeader() {
  const y = window.scrollY;
  header.classList.toggle('is-scrolled', y > 40);
  header.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 0.6);
  lastY = y;
}


/* ---------- PARALLAX (imagens com data-parallax) ---------- */
// Desligado no celular/telas de toque: lá a rolagem é feita fora do JS e o parallax fica "atrasado" e trava
const lightMode = window.matchMedia('(max-width: 700px), (hover: none)').matches;
const parallaxItems = reduceMotion || lightMode ? [] : [...document.querySelectorAll('[data-parallax]')];

function onScrollParallax() {
  const vh = window.innerHeight;
  parallaxItems.forEach(el => {
    const rect = el.parentElement.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > vh) return;
    const speed = parseFloat(el.dataset.parallax);
    // Hero: move só conforme a rolagem (parado no topo da página).
    // Demais: distância do centro do elemento ao centro da tela.
    // (usa a rolagem da página, não a posição da imagem: na entrada o hero está ampliado
    // e a posição dele enganaria o cálculo, abrindo uma faixa preta no topo)
    const offset = el.closest('.hero')
      ? Math.max(window.scrollY, 0) * speed
      : (rect.top + rect.height / 2 - vh / 2) * -speed;
    el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
  });
}

let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    onScrollHeader();
    onScrollParallax();
    ticking = false;
  });
}, { passive: true });
onScrollHeader();
onScrollParallax();


/* ---------- ANIMAÇÕES DE ENTRADA ---------- */
const revealEls = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window && !reduceMotion) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach(el => observer.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('is-visible'));
}


/* ---------- CLIPES: player + lista ---------- */
// Até o play é só uma imagem: o player do YouTube (~1 MB) não pesa na abertura do site.
(function clips() {
  const player = document.querySelector('#clip-player');
  if (!player) return;
  const items = [...document.querySelectorAll('.clip-item')];
  const caption = {
    eyebrow: document.querySelector('[data-clip-eyebrow]'),
    title: document.querySelector('[data-clip-title]'),
    link: document.querySelector('[data-clip-link]'),
    linkLabel: document.querySelector('[data-clip-link-label]'),
  };

  const titleText = item => item.querySelector('.clip-item-title').textContent.trim();

  // Troca a imagem do player pelo vídeo do YouTube, já tocando
  function play(item) {
    const params = new URLSearchParams({ autoplay: '1', rel: '0', playsinline: '1' });
    if (item.dataset.list) params.set('list', item.dataset.list);

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${item.dataset.video}?${params}`;
    iframe.title = `Clipe oficial de ${titleText(item)}`;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(iframe);
  }

  // Monta a imagem com o botão de play para o clipe escolhido
  function facade(item) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'video-facade' + ('letterbox' in item.dataset ? ' is-letterbox' : '');
    btn.setAttribute('aria-label', `Assistir ao clipe oficial de ${titleText(item)}`);
    btn.innerHTML = `<img src="${item.dataset.thumb}" width="1280" height="720" decoding="async" alt="">
      <span class="video-play" aria-hidden="true">
        <span class="video-play-icon"><i class="bi bi-play-fill"><svg><use href="#bi-play-fill"/></svg></i></span>
        <span class="video-play-label">Assistir ao clipe</span>
      </span>`;
    btn.addEventListener('click', () => play(item));
    player.replaceChildren(btn);
  }

  function select(item, autoplay) {
    items.forEach(other => {
      const active = other === item;
      other.classList.toggle('is-active', active);
      other.setAttribute('aria-pressed', String(active));
    });
    caption.eyebrow.textContent = item.querySelector('.clip-item-meta').textContent;
    caption.title.innerHTML = item.querySelector('.clip-item-title').innerHTML;
    caption.link.href = item.dataset.link;
    caption.linkLabel.textContent = item.dataset.linkLabel;
    autoplay ? play(item) : facade(item);
  }

  // Player inicial (já está no HTML): o play toca o clipe ativo
  const first = items.find(i => i.classList.contains('is-active')) || items[0];
  player.querySelector('.video-facade')?.addEventListener('click', () => play(first));

  // Lista: troca para a miniatura do clipe escolhido (só toca quando a pessoa der play)
  items.forEach(item => item.addEventListener('click', () => {
    if (item.classList.contains('is-active')) return;
    select(item, false);
  }));

  // Botões "Assistir ao clipe" em outras seções: descem até o player e tocam o clipe
  document.querySelectorAll('[data-play-clip]').forEach(btn => {
    btn.addEventListener('click', e => {
      const item = items.find(i => i.dataset.video === btn.dataset.playClip);
      if (!item) return;
      e.preventDefault();
      select(item, true);
      player.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });
  });
})();


/* ---------- ESTANTES (ÁLBUNS E SINGLES) ---------- */
// Clicar numa capa da estante mostra aquele lançamento no palco da mesma seção e esconde o anterior.
document.querySelectorAll('.shelf').forEach(shelf => {
  const section = shelf.closest('section');
  const items = shelf.querySelectorAll('.shelf-item');
  const stage = section && section.querySelector('.albums-stage, [data-stage]');
  if (!items.length || !stage) return;

  items.forEach(item => {
    item.addEventListener('click', () => {
      const target = document.getElementById(item.dataset.target || item.dataset.album);
      if (!target || item.classList.contains('is-active')) return;

      // Troca o lançamento em destaque
      stage.querySelectorAll(':scope > article').forEach(panel => {
        panel.hidden = true;
        panel.classList.remove('is-active', 'is-entering');
      });
      target.hidden = false;
      target.classList.add('is-active', 'is-entering');
      target.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
      target.addEventListener('animationend', () => target.classList.remove('is-entering'), { once: true });

      // Marca a capa escolhida na estante
      items.forEach(other => {
        const active = other === item;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });

      // Volta ao topo da seção, com o título visível, se ele saiu da tela
      const head = section.querySelector('.section-head') || stage;
      const headTop = head.getBoundingClientRect().top;
      if (headTop < 0 || stage.getBoundingClientRect().top > window.innerHeight * 0.5) {
        head.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
});


/* ---------- TOQUE NO CELULAR ---------- */
// Sem isto o iPhone não mostra o estado de "pressionado" (:active), que dá o retorno visual do toque.
document.addEventListener('touchstart', () => {}, { passive: true });


/* ---------- PAUSA ANIMAÇÕES EM LOOP FORA DA TELA ---------- */
// A esteira e o vinil giram sem parar; quando não estão visíveis, param para poupar o celular.
if ('IntersectionObserver' in window) {
  const loopObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.classList.toggle('is-paused', !entry.isIntersecting));
  });
  document.querySelectorAll('.marquee-track, .album-vinyl span').forEach(el => loopObserver.observe(el));
}


/* ---------- SEM ARRASTAR IMAGENS E A ESTEIRA ---------- */
// Bloqueia também links que têm imagem dentro (capa do single, logos, estante):
// ao arrastar a imagem de um link, o navegador arrasta o link inteiro.
document.addEventListener('dragstart', e => {
  const el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
  if (!el) return;
  const link = el.closest('a');
  if (el.nodeName === 'IMG' || (link && link.querySelector('img')) || el.closest('.marquee')) {
    e.preventDefault();
  }
});


/* ---------- ANO NO RODAPÉ ---------- */
document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
