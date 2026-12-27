(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const body = document.body;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (new Date() >= new Date(2027, 0, 4)) $('#where').textContent = 'New York City';

  $('#today').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  // Drag anything marked .drag; a press without movement still counts as a tap.
  $$('.drag').forEach((el) => {
    let start, x = 0, y = 0, moved = false;
    el.addEventListener('pointerdown', (e) => {
      start = { x: e.clientX - x, y: e.clientY - y, px: e.clientX, py: e.clientY };
      moved = false;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!start) return;
      if (Math.hypot(e.clientX - start.px, e.clientY - start.py) > 5) moved = true;
      if (!moved) return;
      el.classList.add('held');
      x = e.clientX - start.x;
      y = e.clientY - start.y;
      el.style.translate = `${x}px ${y}px`;
    });
    const drop = () => { start = null; el.classList.remove('held'); };
    el.addEventListener('pointerup', () => {
      if (start && !moved && el.id === 'snap') el.classList.toggle('flipped');
      drop();
    });
    el.addEventListener('pointercancel', drop);
  });
  $('#snap').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.currentTarget.classList.toggle('flipped');
  });

  // Underlines, stamps and numbers animate when they scroll into view.
  const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('seen');
    entry.target.querySelectorAll('.count').forEach((n) => {
      if (calm) return;
      const to = Number(n.dataset.to);
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min((t - t0) / 1200, 1);
        n.textContent = Math.round(to * p);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    seen.unobserve(entry.target);
  }), { threshold: 0.4 });
  $$('h2, article').forEach((el) => seen.observe(el));

  // Lamp: night mode with a light that follows the pointer.
  $('#lamp').addEventListener('click', (e) => {
    const night = body.classList.toggle('night');
    e.currentTarget.setAttribute('aria-pressed', night);
    $('meta[name="theme-color"]').content = night ? '#1c1b22' : '#f4efe3';
  });
  addEventListener('pointermove', (e) => {
    body.style.setProperty('--x', `${e.clientX}px`);
    body.style.setProperty('--y', `${e.clientY}px`);
  });

  // Doodling. Strokes are kept so they survive a resize.
  const page = $('#page');
  const canvas = $('#ink');
  const ctx = canvas.getContext('2d');
  const strokes = [];
  let tool = null, stroke = null;

  const paint = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = ctx.lineJoin = 'round';
    strokes.forEach(({ tool: kind, points }) => {
      ctx.strokeStyle = kind === 'hi' ? 'rgba(255, 214, 40, 0.4)' : '#c4452f';
      ctx.lineWidth = kind === 'hi' ? 18 : 3;
      ctx.beginPath();
      points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();
    });
  };
  const size = () => {
    canvas.width = page.clientWidth;
    canvas.height = page.clientHeight;
    paint();
  };
  new ResizeObserver(size).observe(page);

  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    stroke = { tool, points: [point(e), point(e)] };
    strokes.push(stroke);
    paint();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!stroke) return;
    stroke.points.push(point(e));
    paint();
  });
  ['pointerup', 'pointercancel'].forEach((type) => canvas.addEventListener(type, () => { stroke = null; }));

  $$('[data-tool]').forEach((button) => button.addEventListener('click', () => {
    tool = tool === button.dataset.tool ? null : button.dataset.tool;
    body.classList.toggle('drawing', Boolean(tool));
    $$('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === tool));
  }));
  $('#clear').addEventListener('click', () => { strokes.length = 0; paint(); });

  // Fold the note into a plane, then open the visitor's email app.
  $('#note').addEventListener('submit', (e) => {
    e.preventDefault();
    const note = e.currentTarget;
    const text = $('#msg').value.trim();
    if (!text) return;
    note.classList.add('folding');
    $('#plane').classList.add('fly');
    setTimeout(() => {
      location.href = `mailto:anuvhimnish@gmail.com?subject=${encodeURIComponent('A note from your notebook')}&body=${encodeURIComponent(`Dear Himnish,\n\n${text}`)}`;
      note.classList.remove('folding');
      $('#plane').classList.remove('fly');
    }, calm ? 0 : 1400);
  });

  // The button you were told not to press.
  const setBroken = (broken) => {
    $$('.fall').forEach((el) => {
      el.style.setProperty('--dx', `${Math.random() * 60 - 30}px`);
      el.style.setProperty('--dy', `${Math.random() * 90 - 20}px`);
      el.style.setProperty('--r', `${Math.random() * 14 - 7}deg`);
    });
    body.classList.toggle('broken', broken);
    $('#incident').hidden = !broken;
    (broken ? $('#rollback') : $('#deploy')).focus({ preventScroll: true });
  };
  $('#deploy').addEventListener('click', () => setBroken(true));
  $('#rollback').addEventListener('click', () => setBroken(false));
})();
