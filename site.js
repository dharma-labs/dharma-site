/* DHARMA — shared behaviour: reveals, ambient particles, download feedback.
   Nothing here reaches the network. */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* light / dark. The head script already picked the theme before first paint;
     this only wires the dial and keeps the label honest. */
  var btns = document.querySelectorAll('.theme');
  function label(){
    var next = root.dataset.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';
    btns.forEach(function(b){ b.setAttribute('aria-label', next); });
  }
  btns.forEach(function(b){
    b.addEventListener('click', function(){
      var next = root.dataset.theme === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try { localStorage.setItem('dharma-theme', next); } catch (e) {}
      label();
    });
  });
  label();

  /* reveal on scroll */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('on'); io.unobserve(e.target);} });
    }, {rootMargin:'0px 0px -12% 0px', threshold:.12});
    rv.forEach(function(el){ io.observe(el); });
  } else {
    rv.forEach(function(el){ el.classList.add('on'); });
  }

  /* press feedback: the button admits it worked */
  document.querySelectorAll('.dl[download]').forEach(function(a){
    var lbl = a.querySelector('.lbl'); if (!lbl) return;
    var was = lbl.textContent;
    a.addEventListener('click', function(){
      lbl.textContent = 'Starting…';
      setTimeout(function(){ lbl.textContent = was; }, 1900);
    });
  });

  /* night sky — deterministic-ish scatter so it never looks like a stock texture */
  var stars = document.getElementById('stars');
  if (stars && !reduce) {
    var n = innerWidth < 700 ? 46 : 88, html = '';
    for (var i = 0; i < n; i++) {
      var x = Math.pow(Math.random(), .8) * 100;
      var y = Math.random() * 74;
      html += '<i style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;--o:' +
              (.18 + Math.random() * .62).toFixed(2) + ';--t:' + (3 + Math.random() * 5).toFixed(1) +
              's;--dl:' + (Math.random() * 6).toFixed(1) + 's"></i>';
    }
    stars.innerHTML = html;
  }

  /* drifting motes */
  var motes = document.getElementById('motes');
  if (motes && !reduce) {
    var m = innerWidth < 700 ? 8 : 16, out = '';
    for (var j = 0; j < m; j++) {
      out += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--y:' + (Math.random() * 46).toFixed(1) +
             '%;--s:' + (2 + Math.random() * 3.4).toFixed(1) + 'px;--dx:' + (-60 + Math.random() * 120).toFixed(0) +
             'px;--d:' + (12 + Math.random() * 15).toFixed(1) + 's;--dl:' + (-Math.random() * 22).toFixed(1) + 's"></i>';
    }
    motes.innerHTML = out;
  }

  /* Desktop: the display type is set narrow and loosens as the pointer nears it —
     the headline reacts before you read it. Phones get none of this. */
  var disp = document.querySelector('.display');
  if (disp && !reduce && matchMedia('(pointer:fine)').matches) {
    var sched = false;
    addEventListener('pointermove', function(e){
      if (sched) return;
      sched = true;
      requestAnimationFrame(function(){
        sched = false;
        var r = disp.getBoundingClientRect();
        var dy = Math.max(0, Math.abs(e.clientY - (r.top + r.height / 2)) - r.height / 2);
        var f = Math.max(0, 1 - dy / (innerHeight * .85));
        disp.style.fontStretch = (76 + 24 * f).toFixed(1) + '%';
      });
    }, {passive: true});
  }

  /* the hero insect drifts toward the pointer, loosely */
  var fly = document.getElementById('heroFly'), world = document.getElementById('world');
  if (fly && world && !reduce && matchMedia('(pointer:fine)').matches) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    world.addEventListener('pointermove', function(e){
      var r = world.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 90;
      ty = ((e.clientY - r.top) / r.height - .5) * 60;
      if (!raf) tick();
    });
    world.addEventListener('pointerleave', function(){ tx = 0; ty = 0; if (!raf) tick(); });
    function tick(){
      cx += (tx - cx) * .045; cy += (ty - cy) * .045;
      fly.style.setProperty('--ox', cx.toFixed(1) + 'px');
      fly.style.setProperty('--oy', cy.toFixed(1) + 'px');
      fly.style.setProperty('--rot', (cx * .05).toFixed(2) + 'deg');
      raf = (Math.abs(tx - cx) > .4 || Math.abs(ty - cy) > .4) ? requestAnimationFrame(tick) : null;
    }
  }
})();
