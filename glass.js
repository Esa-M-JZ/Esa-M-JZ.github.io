(() => {
  'use strict';
  const root = document.documentElement;
  const listening = { passive: true };
  const lenses = new Map();
  const moving = new Set();
  let enabled = !root.classList.contains('still');
  let frame = 0, last = 0;

  function paint(lens) {
    const { style, x, y, strength: s } = lens;
    // The idle highlight comes from above the left shoulder of each object.
    style.setProperty('--lens-u', (18 + 32 * s + x * 50).toFixed(1) + '%');
    style.setProperty('--lens-v', (5 + 45 * s + y * 50).toFixed(1) + '%');
    style.setProperty('--lens-power', s.toFixed(3));
    style.setProperty('--lens-dir', (x * 29 - y * 12).toFixed(2) + 'deg');
    if (!lens.tilt) return;
    const length = Math.hypot(x, y);
    const degrees = Math.min(4.6, 3.6 * length);
    style.setProperty('--lens-turn', length < .002 ? '1 0 0 0deg' :
      (-y).toFixed(4) + ' ' + x.toFixed(4) + ' 0 ' + degrees.toFixed(2) + 'deg');
    style.setProperty('--lens-dx', (x * 5).toFixed(2) + 'px');
    style.setProperty('--lens-dy', (y * 4).toFixed(2) + 'px');
  }

  function update(now) {
    const dt = last ? Math.min(55, now - last) : 16;
    moving.forEach(l => {
      const k = 1 - Math.exp(-dt / (l.on ? 70 : 110));
      l.x += (l.ax - l.x) * k;
      l.y += (l.ay - l.y) * k;
      l.strength += (Number(l.on) - l.strength) * k;
      const error = Math.abs(l.ax - l.x) + Math.abs(l.ay - l.y) + Math.abs(Number(l.on) - l.strength);
      if (error < .005) {
        l.x = l.ax;
        l.y = l.ay;
        l.strength = Number(l.on);
        moving.delete(l);
      }
      paint(l);
    });
    last = moving.size ? now : 0;
    frame = moving.size ? requestAnimationFrame(update) : 0;
  }
  function animate(l) {
    moving.add(l);
    if (!frame) frame = requestAnimationFrame(update);
  }
  function reset(l) {
    clearTimeout(l.release);
    l.ax = l.ay = l.x = l.y = l.strength = 0;
    l.on = false;
    moving.delete(l);
    paint(l);
  }
  function sync(l) {
    const awake = enabled && l.visible && !document.hidden;
    l.host.toggleAttribute('data-lit', awake);
    if (!awake) reset(l);
  }
  const inView = 'IntersectionObserver' in window ?
    new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const l = lenses.get(entry.target);
        l.visible = entry.isIntersecting;
        sync(l);
      });
    }, { rootMargin: '80px' }) : null;

  function lensFor(host) {
    const surface = (host.classList.contains('gameart') && host.querySelector('span')) || host;
    const l = {
      host, style: surface.style, visible: !inView,
      tilt: host.classList.contains('toy'), release: 0,
      ax: 0, ay: 0, x: 0, y: 0, strength: 0, on: false
    };
    lenses.set(host, l);
    if (inView) inView.observe(host);
    else sync(l);
    const clamp = v => Math.max(-1, Math.min(1, v));
    function follow(e) {
      if (!enabled || !l.visible || !e.isPrimary) return;
      clearTimeout(l.release);
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      l.ax = clamp((e.clientX - r.left) * 2 / r.width - 1);
      l.ay = clamp((e.clientY - r.top) * 2 / r.height - 1);
      l.on = true;
      animate(l);
    }
    function rest() {
      l.on = false;
      l.ax = l.ay = 0;
      animate(l);
    }
    function leave(e) {
      if (!e.isPrimary || !l.on) return;
      clearTimeout(l.release);
      if (e.pointerType === 'touch') l.release = setTimeout(rest, 140);
      else rest();
    }
    host.addEventListener('pointerdown', follow, listening);
    host.addEventListener('pointermove', follow, listening);
    host.addEventListener('pointerleave', leave, listening);
    host.addEventListener('pointercancel', leave, listening);
    host.addEventListener('pointerup', e => {
      if (e.pointerType !== 'mouse') leave(e);
    }, listening);
  }
  document.querySelectorAll('#cards .toy, #games .gameart, #games .pill, #skills .terminal').forEach(lensFor);
  document.addEventListener('visibilitychange', () => lenses.forEach(sync));
  window.addEventListener('mjz-motion', e => {
    enabled = Boolean(e.detail);
    lenses.forEach(sync);
  });
})();
