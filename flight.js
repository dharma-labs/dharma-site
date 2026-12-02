/* The one dramatic moment: a creature tracking a drawn path as you scroll.
   Generic — any .flight section with a ghost path and a .bfly/.drifter works. */
(function(){
  var sec = document.querySelector('.flight');
  if (!sec) return;

  var stage = sec.querySelector('.stage');
  var ghost = sec.querySelector('.trail-ghost');
  var live  = sec.querySelector('.trail-live');
  var fly   = sec.querySelector('.bfly.track') || sec.querySelector('#flyPath') || sec.querySelector('.drifter');
  var acts  = Array.prototype.slice.call(sec.querySelectorAll('.act'));
  if (!ghost || !live) return;

  var vb = (sec.querySelector('.trail').getAttribute('viewBox') || '0 0 1200 800').split(/\s+/).map(Number);
  var len = ghost.getTotalLength();

  live.style.strokeDasharray = len;
  if (fly) fly.classList.add('track');
  acts.forEach(function(a){ a.style.setProperty('--span', a.getAttribute('data-span') || '.30'); });

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    live.style.strokeDashoffset = 0;
    acts.forEach(function(a){ a.classList.add('on'); });
    return;
  }

  var p = 0, shown = 0, ticking = false;

  function frame(){
    ticking = false;
    var r = sec.getBoundingClientRect();
    var run = sec.offsetHeight - stage.offsetHeight;
    var prog = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
    shown += (prog - shown) * .18;                 /* the creature lags the finger */
    if (Math.abs(prog - shown) < .0004) shown = prog;

    var rect = stage.getBoundingClientRect();
    var pt  = ghost.getPointAtLength(len * shown);
    var pt2 = ghost.getPointAtLength(Math.min(len, len * shown + 4));
    var ax  = pt.x / vb[2] * rect.width,  ay  = pt.y / vb[3] * rect.height;
    var bx  = pt2.x / vb[2] * rect.width, by  = pt2.y / vb[3] * rect.height;

    if (fly) {
      fly.style.setProperty('--ox', ax.toFixed(1) + 'px');
      fly.style.setProperty('--oy', ay.toFixed(1) + 'px');
      fly.style.setProperty('--rot', (Math.atan2(by - ay, bx - ax) * 57.2958 * .5).toFixed(1) + 'deg');
    }
    live.style.strokeDashoffset = (len * (1 - Math.min(1, shown * 1.06))).toFixed(1);

    acts.forEach(function(a){
      var at = parseFloat(a.getAttribute('data-at'));
      var span = parseFloat(a.getAttribute('data-span') || '.30');
      a.classList.toggle('on', shown >= at && shown <= at + span);
    });

    if (Math.abs(prog - shown) > .0004) schedule();
  }
  function schedule(){ if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  frame();
})();
