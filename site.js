(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The seam marker tracks scroll position down the bisection.
  const mark = document.getElementById('seamMark');
  if (mark) {
    let raf = 0;
    const move = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? scrollY / max : 0;
      mark.style.top = `${(p * 100).toFixed(2)}%`;
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(move); }, { passive: true });
    addEventListener('resize', move);
    move();
  }

  // Reveal on entry.
  const targets = document.querySelectorAll('.side, .straddle, .cap, .claims li, .mast-in');
  targets.forEach(el => el.classList.add('reveal'));
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    targets.forEach(el => io.observe(el));
  }

  // One click, straight to the APK. Give the press a visible answer.
  for (const btn of document.querySelectorAll('.dl')) {
    const label = btn.querySelector('.dl-label');
    const original = label.textContent;
    btn.addEventListener('click', () => {
      btn.classList.add('is-busy');
      label.textContent = 'Starting';
      setTimeout(() => {
        btn.classList.remove('is-busy');
        label.textContent = original;
      }, 1800);
    });
  }
})();
