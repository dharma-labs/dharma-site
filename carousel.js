/* DHARMA — app preview. One screen in focus, the next two leaning in at the edges.
   Nothing here reaches the network. */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-carousel]').forEach(function(root){
    var view   = root.querySelector('.pv-view');
    var track  = root.querySelector('.pv-track');
    var prev   = root.querySelector('.pv-arrow.prev');
    var next   = root.querySelector('.pv-arrow.next');
    var dotsBox= root.querySelector('.pv-dots');
    var count  = root.querySelector('.pv-count');
    var slides = Array.prototype.slice.call(track.children);
    var i = 0, drag = null, moved = 0;

    slides.forEach(function(s, n){
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'pv-dot'; d.setAttribute('role', 'tab');
      d.setAttribute('aria-label', 'Screen ' + (n + 1));
      d.addEventListener('click', function(){ go(n); });
      dotsBox.appendChild(d);
    });
    var dots = Array.prototype.slice.call(dotsBox.children);

    function centre(n){
      var s = slides[n];
      return view.clientWidth / 2 - (s.offsetLeft + s.offsetWidth / 2);
    }
    function paint(px){ track.style.transform = 'translateX(' + px.toFixed(1) + 'px)'; }

    function go(n, instant){
      i = Math.max(0, Math.min(slides.length - 1, n));
      if (instant) track.style.transition = 'none';
      paint(centre(i));
      if (instant) requestAnimationFrame(function(){ track.style.transition = ''; });

      slides.forEach(function(s, k){ s.classList.toggle('is-on', k === i); s.tabIndex = k === i ? 0 : -1; });
      dots.forEach(function(d, k){ d.classList.toggle('on', k === i); d.setAttribute('aria-selected', k === i); });
      if (count) count.textContent = (i + 1) + ' / ' + slides.length;
      prev.disabled = i === 0;
      next.disabled = i === slides.length - 1;
    }

    prev.addEventListener('click', function(){ go(i - 1); });
    next.addEventListener('click', function(){ go(i + 1); });

    /* the screens leaning in are the affordance — tap one to step to it */
    slides.forEach(function(s, k){
      s.addEventListener('click', function(){ if (k !== i && moved < 9) go(k); });
    });

    view.addEventListener('keydown', function(e){
      if (e.key === 'ArrowLeft')  { e.preventDefault(); go(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      if (e.key === 'Home')       { e.preventDefault(); go(0); }
      if (e.key === 'End')        { e.preventDefault(); go(slides.length - 1); }
    });

    view.addEventListener('pointerdown', function(e){
      if (e.button) return;
      drag = { x: e.clientX, t: Date.now() };
      moved = 0;
      view.setPointerCapture(e.pointerId);
      track.style.transition = 'none';
    });
    view.addEventListener('pointermove', function(e){
      if (!drag) return;
      moved = e.clientX - drag.x;
      paint(centre(i) + moved);
    });
    function release(){
      if (!drag) return;
      var d = moved, dt = Date.now() - drag.t;
      drag = null;
      track.style.transition = '';
      go(Math.abs(d) > 34 || (Math.abs(d) > 14 && dt < 250) ? i + (d < 0 ? 1 : -1) : i);
      setTimeout(function(){ moved = 0; }, 40);
    }
    view.addEventListener('pointerup', release);
    view.addEventListener('pointercancel', release);

    addEventListener('resize', function(){ go(i, true); }, { passive: true });
    /* open on the middle screen: neighbours leaning in on both sides is what
     tells the reader the strip keeps going, and it centres the first look */
  go(Math.floor((slides.length - 1) / 2), true);
  });
})();
