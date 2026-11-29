(() => {
  const canvas = document.querySelector('[data-space-canvas]');
  const dot = document.querySelector('[data-cursor-dot]');
  const ring = document.querySelector('[data-cursor-ring]');
  if (!(canvas instanceof HTMLCanvasElement) || !dot || !ring) return;
  const context = canvas.getContext('2d');
  if (!context) return;

  const root = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const interactive = 'a, button, input, textarea, select, label, summary, audio, video, [role="button"], [contenteditable], .table-scroll, pre';
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let position = null;
  let ringX = 0;
  let ringY = 0;
  let particles = [];
  let ripples = [];
  const enabled = () => fine.matches && !reduced.matches;

  function resize() {
    width = innerWidth;
    height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    position = null;
    particles = [];
    ripples = [];
    root.classList.remove('cursor-active', 'cursor-hover', 'cursor-down');
    context.clearRect(0, 0, width, height);
  }

  function addParticle(x, y, vx, vy, life, size, alpha) {
    particles.push({ x, y, vx, vy, life, max: life, size, alpha });
    if (particles.length > 220) particles.splice(0, particles.length - 220);
  }

  function draw(now) {
    frame = 0;
    const dt = Math.min((now - previous) / 1000, .04);
    previous = now;
    context.clearRect(0, 0, width, height);
    let following = false;
    if (position) {
      // Time-based easing keeps the outer ring consistent on high-refresh screens.
      const ease = 1 - Math.exp(-17 * dt);
      ringX += (position.x - ringX) * ease;
      ringY += (position.y - ringY) * ease;
      ring.style.left = `${ringX}px`;
      ring.style.top = `${ringY}px`;
      following = Math.abs(position.x - ringX) + Math.abs(position.y - ringY) > .1;
    }
    particles = particles.filter((particle) => particle.life > 0);
    ripples = ripples.filter((ripple) => ripple.life > 0);
    for (const particle of particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      context.globalAlpha = Math.max(0, particle.life / particle.max) * particle.alpha;
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    }
    for (const ripple of ripples) {
      ripple.life -= dt;
      const progress = 1 - Math.max(0, ripple.life / ripple.max);
      context.globalAlpha = (1 - progress) * .42;
      context.strokeStyle = '#f2f2ef';
      context.lineWidth = .8;
      context.beginPath();
      context.arc(ripple.x, ripple.y, 8 + progress * 125, 0, Math.PI * 2);
      context.stroke();
    }
    context.globalAlpha = 1;
    if (particles.length || ripples.length || following) frame = requestAnimationFrame(draw);
  }

  function start() {
    if (frame || !enabled()) return;
    previous = performance.now();
    frame = requestAnimationFrame(draw);
  }

  document.addEventListener('pointermove', (event) => {
    if (!enabled() || event.pointerType !== 'mouse') return;
    const x = event.clientX;
    const y = event.clientY;
    if (position) {
      const count = Math.min(10, Math.floor(Math.hypot(x - position.x, y - position.y) / 5));
      for (let i = 0; i < count; i++) {
        const t = (i + 1) / count;
        addParticle(position.x + (x - position.x) * t, position.y + (y - position.y) * t,
          (Math.random() - .5) * 7, (Math.random() - .5) * 7, .45 + Math.random() * .25,
          .6 + Math.random() * .7, .4);
      }
    } else {
      ringX = x;
      ringY = y;
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
    }
    position = { x, y };
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    root.classList.add('cursor-active');
    root.classList.toggle('cursor-hover', Boolean(event.target.closest(interactive)));
    start();
  }, { passive: true });

  document.addEventListener('click', (event) => {
    if (!enabled() || event.detail === 0 || !(event.target instanceof Element)) return;
    // Only empty layout surfaces react; text selection and native controls stay native.
    if (!event.target.matches('body, main, .site-shell, .container, .home-hero, .home-grid, .portrait-column')) return;
    if (event.target.closest(interactive)) return;
    ripples.push({ x: event.clientX, y: event.clientY, life: 1.1, max: 1.1 });
    if (ripples.length > 8) ripples.shift();
    for (let i = 0; i < 26; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 22 + Math.random() * 100;
      addParticle(event.clientX, event.clientY, Math.cos(angle) * speed, Math.sin(angle) * speed,
        .6 + Math.random() * .7, .6 + Math.random() * 1.1, .65);
    }
    start();
  });
  document.addEventListener('pointerdown', (event) => {
    if (enabled() && event.pointerType === 'mouse') root.classList.add('cursor-down');
  });
  document.addEventListener('pointerup', () => root.classList.remove('cursor-down'));
  document.addEventListener('keydown', clear);
  document.documentElement.addEventListener('pointerleave', clear);
  window.addEventListener('blur', clear);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
  fine.addEventListener('change', clear);
  reduced.addEventListener('change', clear);
  resize();
})();
