/* ══ GUILLIN PAYSAGES – ECOMOW ════════════════════════════════════
   Main application script: particle canvas, grass blades,
   robot detach animation, scroll reveals, nav behaviour.
══════════════════════════════════════════════════════════════════ */

/* ── Particle canvas (hero background flux) ─────────────────── */
(function initParticles() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  const COLORS = ['#40916c','#52b788','#74c69d','#b7e4c7','#2d6a4f'];

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function createParticle() {
    return {
      x: Math.random() * W,
      y: H + 10,
      r: Math.random() * 2.5 + .5,
      vx: (Math.random() - .5) * .4,
      vy: -Math.random() * .6 - .2,
      alpha: Math.random() * .5 + .1,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 0,
      maxLife: Math.random() * 300 + 150,
    };
  }

  function init() {
    resize();
    particles = Array.from({ length: 120 }, () => {
      const p = createParticle();
      p.y = Math.random() * H;
      return p;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach((p, i) => {
      p.x  += p.vx + Math.sin(p.life * .02) * .3;
      p.y  += p.vy;
      p.life++;
      const fade = Math.min(p.life / 30, 1) * Math.min((p.maxLife - p.life) / 30, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * fade;
      ctx.fill();
      if (p.life >= p.maxLife || p.y < -20) {
        particles[i] = createParticle();
      }
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  init();
  draw();
})();

/* ── Grass blades generator ──────────────────────────────────── */
(function initGrass() {
  const container = document.getElementById('grass-blades');
  if (!container) return;
  const count = Math.floor(window.innerWidth / 6);
  for (let i = 0; i < count; i++) {
    const blade = document.createElement('span');
    blade.className = 'grass-blade';
    const h = Math.random() * 40 + 18;
    const delay = Math.random() * 3;
    const dur = Math.random() * 2 + 2;
    blade.style.cssText = `
      height:${h}px;
      opacity:${Math.random() * .5 + .3};
      animation-duration:${dur}s;
      animation-delay:${delay}s;
      background: linear-gradient(to top,
        #1b4332 0%,
        ${Math.random() > .5 ? '#40916c' : '#52b788'} 100%);
    `;
    container.appendChild(blade);
  }
})();

/* ── Sticky nav ──────────────────────────────────────────────── */
(function initNav() {
  const nav    = document.getElementById('nav');
  const burger = document.getElementById('burger');
  if (!nav) return;

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  burger?.addEventListener('click', () => nav.classList.toggle('open'));

  document.querySelectorAll('.nav-mobile a').forEach(a =>
    a.addEventListener('click', () => nav.classList.remove('open'))
  );
})();

/* ── Intersection observer for reveal animations ─────────────── */
(function initReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const delay = el.dataset.delay ? parseFloat(el.dataset.delay) : 0;
      setTimeout(() => el.classList.add('visible'), delay * 1000);
      io.unobserve(el);
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.service-card, .why-card').forEach((el, i) => {
    el.dataset.delay = (i % 3) * 0.12;
    io.observe(el);
  });
})();

/* ── Robot detach animation ──────────────────────────────────── */
(function initDetach() {
  const wrapper = document.getElementById('robot-detach');
  if (!wrapper) return;

  const io = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    triggerDetach();
    io.disconnect();
  }, { threshold: .3 });

  io.observe(wrapper);

  function triggerDetach() {
    const robot = document.getElementById('detach-robot');
    const grid  = document.getElementById('services-grid');
    if (!robot || !grid) return;

    robot.style.transition = 'transform .4s ease';
    robot.style.transform  = 'scale(1.12)';

    setTimeout(() => {
      robot.style.transform = 'scale(.9)';

      setTimeout(() => {
        robot.style.transition = 'transform .5s ease, opacity .5s ease';
        robot.style.transform  = 'scale(.4)';
        robot.style.opacity    = '0';

        const cards = grid.querySelectorAll('.service-card');
        cards.forEach((card, i) => {
          card.style.transitionDelay = `${i * 0.08}s`;
        });
      }, 200);
    }, 400);
  }
})();

/* ── Counter animation for hero stats ───────────────────────── */
(function initCounters() {
  const statNums = document.querySelectorAll('.stat-num');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const text = el.textContent.trim();
      const match = text.match(/(\d+)/);
      if (!match) return;
      const target = parseInt(match[1]);
      const suffix = text.replace(/\d+/, '');
      let current = 0;
      const step = Math.ceil(target / 60);
      const interval = setInterval(() => {
        current = Math.min(current + step, target);
        el.textContent = current + suffix;
        if (current >= target) clearInterval(interval);
      }, 18);
      io.unobserve(el);
    });
  }, { threshold: .5 });

  statNums.forEach(n => io.observe(n));
})();

/* ── Smooth anchor scroll offset for fixed nav ───────────────── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ── Contact form submit (demo) ──────────────────────────────── */
window.handleForm = function(e) {
  e.preventDefault();
  const btn     = document.getElementById('form-btn');
  const success = document.getElementById('form-success');
  const form    = document.getElementById('contact-form');

  btn.innerHTML = 'Envoi en cours…';
  btn.disabled  = true;

  setTimeout(() => {
    form.querySelectorAll('input, select, textarea').forEach(f => f.value = '');
    btn.style.display     = 'none';
    success.style.display = 'flex';
    setTimeout(() => {
      btn.style.display = '';
      success.style.display = 'none';
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>Envoyer ma demande';
      btn.disabled  = false;
    }, 4000);
  }, 1200);
};

/* ── Parallax micro-effect on hero robot ─────────────────────── */
(function initParallax() {
  const robot = document.getElementById('robot-hero');
  if (!robot) return;
  window.addEventListener('mousemove', (e) => {
    const xRel = (e.clientX / window.innerWidth  - .5) * 14;
    const yRel = (e.clientY / window.innerHeight - .5) * 8;
    robot.style.transform = `translate(${xRel}px, ${yRel}px)`;
  }, { passive: true });
})();

/* ── Testimonials infinite scroll pause on hover ─────────────── */
(function initTestiInteract() {
  const inner = document.getElementById('testimonials-inner');
  if (!inner) return;
  const track = document.getElementById('testimonials-track');
  track?.addEventListener('mouseenter', () => inner.style.animationPlayState = 'paused');
  track?.addEventListener('mouseleave', () => inner.style.animationPlayState = '');
})();
