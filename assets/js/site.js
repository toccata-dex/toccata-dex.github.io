// Toccata project page: autoplay clips in view, pause-all, hero toggle, carousels, section highlighting, reveal, BibTeX copy.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zh = document.documentElement.lang.startsWith('zh');
  const T = zh ? { play: '播放所有动画', pause: '暂停所有动画', copied: '已复制 BibTeX' }
             : { play: 'Play all motion', pause: 'Pause all motion', copied: 'BibTeX copied' };
  const pauseBtn = document.querySelector('.dx-navpause');
  let paused = reduce;

  // ---------------------------------------------------------------- clips play only while visible
  const units = [...document.querySelectorAll('[data-play-unit] video')];
  const visible = new Set();
  const sync = (v) => {
    if (!paused && visible.has(v)) {
      if (v.preload === 'none') v.preload = 'auto';
      const p = v.play();
      if (p) p.catch(() => v.closest('[data-play-unit]')?.setAttribute('data-play-refused', ''));
    } else if (!v.paused) v.pause();
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
      sync(e.target);
    }
  }, { threshold: 0.25 });
  units.forEach((v) => io.observe(v));

  const setPaused = (p) => {
    paused = p;
    pauseBtn.toggleAttribute('data-paused', p);
    pauseBtn.setAttribute('aria-label', p ? T.play : T.pause);
    units.forEach(sync);
    if (p) document.querySelectorAll('video[controls]').forEach((v) => v.pause());
  };
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  if (paused) setPaused(true);

  // ---------------------------------------------------------------- hero: simulation / real robot
  const hero = document.querySelector('.dx-hero');
  hero?.querySelectorAll('.dx-teaser-hands button').forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    hero.querySelectorAll('.dx-teaser-hands button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    const v = hero.querySelector('video');
    v.poster = b.dataset.poster;
    v.src = b.dataset.src;
    v.setAttribute('aria-label', b.dataset.label);
    hero.querySelector('.dx-note').textContent = b.dataset.note;
    v.load();
    sync(v);
  }));

  // ---------------------------------------------------------------- carousels
  document.querySelectorAll('.dx-carousel').forEach((c) => {
    const track = c.querySelector('.dx-carousel-track');
    const [prev, next] = c.querySelectorAll('.dx-carousel-button');
    const step = () => {
      const item = track.querySelector('.dx-carousel-item');
      return item.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 16);
    };
    const update = () => {
      const atStart = track.scrollLeft <= 2;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      track.toggleAttribute('data-at-start', atStart);
      track.toggleAttribute('data-at-end', atEnd);
      prev.setAttribute('aria-disabled', String(atStart));
      next.setAttribute('aria-disabled', String(atEnd));
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { next.click(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { prev.click(); e.preventDefault(); }
    });
    // drag with a mouse; touch scrolls natively
    let x0 = 0, s0 = 0, dragging = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      dragging = true; x0 = e.clientX; s0 = track.scrollLeft;
      track.classList.add('is-dragging'); track.setPointerCapture(e.pointerId);
    });
    track.addEventListener('pointermove', (e) => { if (dragging) track.scrollLeft = s0 - (e.clientX - x0); });
    const end = () => {
      if (!dragging) return;
      dragging = false; track.classList.remove('is-dragging');
      const k = Math.round(track.scrollLeft / step());
      track.scrollTo({ left: k * step(), behavior: reduce ? 'auto' : 'smooth' });
    };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);
    update();
  });

  // ---------------------------------------------------------------- section highlighting in the local nav
  const links = [...document.querySelectorAll('.dx-localnav-links a[href^="#"]')];   // the language link is not a section
  const parts = links.map((a) => document.querySelector(a.getAttribute('href')));
  const mark = () => {
    const y = innerHeight * 0.35;
    let cur = -1;
    parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top <= y) cur = i; });
    if (cur >= 0 && parts[cur].getBoundingClientRect().bottom < y) cur = -1;
    links.forEach((a, i) => a.setAttribute('aria-current', String(i === cur)));
  };
  addEventListener('scroll', mark, { passive: true });
  mark();

  // ---------------------------------------------------------------- reveal on scroll
  if (!reduce && 'IntersectionObserver' in window) {
    const els = [...document.querySelectorAll('[data-reveal]')].filter((el) => el.getBoundingClientRect().top > innerHeight);
    els.forEach((el) => el.classList.add('is-pending'));
    const ro = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.remove('is-pending'); ro.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => ro.observe(el));
  }

  // ---------------------------------------------------------------- copy BibTeX
  document.querySelectorAll('.dx-copy').forEach((b) => b.addEventListener('click', async () => {
    const text = document.getElementById(b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(text); } catch {
      const r = document.createRange(); r.selectNodeContents(document.getElementById(b.dataset.copy));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges();
    }
    b.setAttribute('data-copied', '');
    const st = b.parentElement.querySelector('[data-copy-status]');
    if (st) st.textContent = T.copied;
    setTimeout(() => { b.removeAttribute('data-copied'); if (st) st.textContent = ''; }, 1600);
  }));
})();
