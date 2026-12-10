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
const parallaxItems = reduceMotion ? [] : [...document.querySelectorAll('[data-parallax]')];

function onScrollParallax() {
  const vh = window.innerHeight;
  parallaxItems.forEach(el => {
    const rect = el.parentElement.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > vh) return;
    const speed = parseFloat(el.dataset.parallax);
    // Hero: move só conforme a rolagem (parado no topo da página).
    // Demais: distância do centro do elemento ao centro da tela.
    const offset = el.closest('.hero')
      ? -rect.top * speed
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


/* ---------- CLIPE: carrega o YouTube só quando clicar no play ---------- */
// Até o clique é só uma imagem: o player do YouTube (~1 MB) não pesa na abertura do site.
document.querySelectorAll('.video-facade').forEach(btn => {
  btn.addEventListener('click', () => {
    const params = new URLSearchParams({ autoplay: '1', rel: '0', playsinline: '1' });
    if (btn.dataset.list) params.set('list', btn.dataset.list);

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.video}?${params}`;
    iframe.title = btn.getAttribute('aria-label');
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';

    btn.replaceWith(iframe);
    iframe.focus();
  });
});


/* ---------- ESTANTE DE ÁLBUNS ---------- */
// Clicar numa capa da estante mostra aquele álbum no palco e esconde o anterior.
(function shelf() {
  const items = document.querySelectorAll('.shelf-item');
  const stage = document.querySelector('.albums-stage');
  if (!items.length || !stage) return;

  items.forEach(item => {
    item.addEventListener('click', () => {
      const target = document.getElementById(item.dataset.album);
      if (!target || item.classList.contains('is-active')) return;

      // Troca o álbum em destaque
      stage.querySelectorAll('.album').forEach(album => {
        album.hidden = true;
        album.classList.remove('is-active', 'is-entering');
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

      // Volta ao topo da seção, com o título "Álbuns" visível, se ele saiu da tela
      const head = document.querySelector('#albuns .section-head') || stage;
      const headTop = head.getBoundingClientRect().top;
      if (headTop < 0 || stage.getBoundingClientRect().top > window.innerHeight * 0.5) {
        head.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
})();


/* ---------- SEM ARRASTAR IMAGENS E A ESTEIRA ---------- */
// O CSS já bloqueia no Chrome/Safari; isto cobre o Firefox.
document.addEventListener('dragstart', e => {
  const el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
  if (el && (el.nodeName === 'IMG' || el.closest('.marquee'))) e.preventDefault();
});


/* ---------- ANO NO RODAPÉ ---------- */
document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
