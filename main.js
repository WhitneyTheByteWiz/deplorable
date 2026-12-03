/* Swarm — comb ripples, flying bees, hive trace. All decorative motion respects reduced-motion. */
(function () {
  'use strict';

  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mq.matches;

  /* ---------------- brand image fallback (shared, no inline handlers) ---------------- */
  window.__brandImg = function (img) {
    img.onerror = function () { img.onerror = null; img.src = 'swarm.svg'; };
  };

  /* viewport cached once — reading innerWidth per frame forces a sync layout */
  var vw = window.innerWidth, vh = window.innerHeight, vTimer = 0;
  function measureVW() { vw = window.innerWidth; vh = window.innerHeight; }
  window.addEventListener('resize', function () { clearTimeout(vTimer); vTimer = setTimeout(measureVW, 150); });
  if (window.visualViewport && window.visualViewport.addEventListener) {
    window.visualViewport.addEventListener('resize', measureVW);
  }

  /* ---------------- comb background ---------------- */
  var comb = document.getElementById('comb');
  if (comb && !reduce) {
    var ctx = comb.getContext('2d');
    var tile = null, tileSize = 96, pat = null, rip = null, bg = null;
    var cw = 0, ch = 0;

    function hex(g, cx, cy, r) {
      g.beginPath();
      for (var k = 0; k < 6; k++) {
        var a = Math.PI / 180 * (60 * k - 90);
        var x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        k ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
      g.stroke();
    }

    function buildTile() {
      var c = document.createElement('canvas');
      c.width = tileSize; c.height = Math.round(tileSize * 1.732);
      var g = c.getContext('2d');
      g.strokeStyle = 'rgba(231,154,16,.20)';
      g.lineWidth = 1;
      var r = tileSize * 0.5, dx = tileSize * 0.75;
      for (var i = -1; i <= 2; i++) {
        for (var j = -1; j <= 3; j++) {
          hex(g, dx * (i * 2) + (j % 2 ? dx : 0), r * j, r);
          hex(g, dx * (i * 2 + 3) + (j % 2 ? dx : 0), r * j, r);
        }
      }
      tile = c;
      pat = ctx.createPattern(tile, 'repeat');
    }

    // pre-render the ripple once; drawImage is far cheaper than rebuilding a gradient per frame
    function buildRipple() {
      var S = 512;
      var c = document.createElement('canvas');
      c.width = c.height = S;
      var g = c.getContext('2d');
      var grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      grad.addColorStop(0, 'rgba(255,198,61,.34)');
      grad.addColorStop(0.45, 'rgba(231,154,16,.14)');
      grad.addColorStop(1, 'rgba(231,154,16,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, S, S);
      rip = c;
    }

    function sizeComb() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = comb.clientWidth, h = comb.clientHeight;
      if (w === cw && h === ch) return;
      cw = w; ch = h;
      comb.width = Math.round(w * dpr);
      comb.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // rasterize the static honeycomb once into an offscreen canvas
      bg.width = comb.width; bg.height = comb.height;
      var bgc = bg.getContext('2d');
      bgc.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgc.fillStyle = pat;
      bgc.fillRect(0, 0, w, h);
      ctx.fillStyle = pat;
    }

    buildTile();
    buildRipple();
    bg = document.createElement('canvas');
    sizeComb();

    var rTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rTimer);
      rTimer = setTimeout(sizeComb, 120);
    });

    var live = true, t = 0, last = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { live = en[0].isIntersecting; }, { threshold: 0 }).observe(comb);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden && live) last = 0; });

    (function loop(now) {
      requestAnimationFrame(loop);
      if (!live || document.hidden) { last = now; return; }
      if (!last) last = now;
      var step = Math.min(now - last, 60);
      last = now;
      t += 0.004 * (step / 16.7);
      var w = cw, h = ch;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bg, 0, 0);

      var rx = w * (0.5 + 0.34 * Math.cos(t));
      var ry = h * (0.46 + 0.3 * Math.sin(t * 0.8));
      var rad = Math.max(w, h) * (0.42 + 0.1 * Math.sin(t * 1.4));
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(rip, rx - rad, ry - rad, rad * 2, rad * 2);
      ctx.globalCompositeOperation = 'source-over';
    })(0);
  }

  /* ---------------- flying bees ---------------- */
  var sky = document.getElementById('sky');
  if (sky && !reduce) {
    var BEE_SVG =
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
      '<ellipse cx="16" cy="23" rx="8" ry="3.5" fill="#000" opacity=".28"/>' +
      '<g class="bee-wing" fill="#f7ecd7" opacity=".8">' +
      '<ellipse cx="11" cy="9" rx="7" ry="4.5"/>' +
      '<ellipse cx="21" cy="9" rx="7" ry="4.5"/></g>' +
      '<ellipse cx="16" cy="20" rx="6.5" ry="8.5" fill="#e79a10"/>' +
      '<path d="M9.8 17h12.4M10 21h12M11 25h10" stroke="#17120a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="12.8" cy="14" r="1.4" fill="#17120a"/>' +
      '<circle cx="19.2" cy="14" r="1.4" fill="#17120a"/>' +
      '</svg>';

    var bees = [];
    var COUNT = window.innerWidth < 640 ? 3 : 5;

    function makeBee() {
      var el = document.createElement('div');
      el.className = 'bee';
      el.innerHTML = BEE_SVG;
      sky.appendChild(el);
      var W = vw, H = vh;
      return {
        el: el,
        x: Math.random() * W,
        y: Math.random() * H,
        a: Math.random() * Math.PI * 2,
        sp: 0.6 + Math.random() * 1.1,
        wob: Math.random() * Math.PI * 2,
        turn: (Math.random() - 0.5) * 0.03
      };
    }

    for (var b = 0; b < COUNT; b++) bees.push(makeBee());

    var fly = true, raf = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        fly = en[0].isIntersecting;
        if (fly && !raf) raf = requestAnimationFrame(flight);
      }, { threshold: 0 }).observe(sky);
    }

    function move(t) {
      var W = vw, H = vh;
      for (var i = 0; i < bees.length; i++) {
        var e = bees[i];
        e.a += e.turn + Math.sin(t * 0.7 + i) * 0.02;
        e.wob += 0.09;
        var nx = e.x + Math.cos(e.a) * e.sp * 2.6;
        var ny = e.y + Math.sin(e.a) * e.sp * 1.7 + Math.sin(e.wob) * 0.8;
        if (nx < 40 || nx > W - 40) { e.a = Math.PI - e.a; nx = e.x; }
        if (ny < 40 || ny > H - 60) { e.a = -e.a; ny = e.y; }
        e.x = nx; e.y = ny;
        e.el.style.transform =
          'translate(' + (e.x - 13).toFixed(1) + 'px,' + (e.y - 13).toFixed(1) + 'px) rotate(' +
          (e.a * 180 / Math.PI + 90).toFixed(1) + 'deg) scale(' + (e.sp > 1.2 ? 1.15 : 0.85).toFixed(2) + ')';
      }
    }

    function flight(now) {
      if (!fly || document.hidden) { raf = 0; return; }
      move(now / 1000);
      raf = requestAnimationFrame(flight);
    }
    raf = requestAnimationFrame(flight);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && fly && !raf) raf = requestAnimationFrame(flight);
    });
  }

  // follow the user if they change the setting mid-session
  if (mq.addEventListener) {
    mq.addEventListener('change', function (e) { reduce = e.matches; location.reload(); });
  }

  /* ---------------- reveal on scroll ---------------- */
  var rev = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rev.forEach(function (el) { io.observe(el); });
  } else {
    rev.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- mobile nav ---------------- */
  var topIn = document.getElementById('topIn');
  var navToggle = document.getElementById('navToggle');
  var navSheet = document.getElementById('navSheet');
  var sheetOpen = false;
  var closeSheet = function () {
    if (!navSheet) return;
    sheetOpen = false;
    navSheet.setAttribute('data-open', 'false');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    if (topIn) topIn.removeAttribute('data-open');
    document.body.style.overflow = '';
    // only move focus when actually closing the sheet, not on a link tap mid-navigation
    if (document.activeElement === document.body && navToggle && window.matchMedia('(max-width: 860px)').matches) {
      navToggle.focus();
    }
  };
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      sheetOpen = navSheet.getAttribute('data-open') !== 'true';
      navSheet.setAttribute('data-open', String(sheetOpen));
      navToggle.setAttribute('aria-expanded', String(sheetOpen));
      if (topIn) { sheetOpen ? topIn.setAttribute('data-open', 'true') : topIn.removeAttribute('data-open'); }
      document.body.style.overflow = sheetOpen ? 'hidden' : '';
    });
    navSheet.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        closeSheet();
        if (e.target.closest('a')) e.target.focus();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheetOpen) closeSheet();
    });
    window.addEventListener('resize', function () {
      if (vw > 860) closeSheet();
    });
  }

  /* ---------------- hive trace ---------------- */
  var traceEl = document.getElementById('trace');
  var noteEl = document.getElementById('demoNote');
  var srEl = document.getElementById('srStatus');
  var release = document.getElementById('release');

  var SCRIPT = [
    ['QUEEN', 'directive received', 'find the three fastest ways to ship this'],
    ['QUEEN', 'comb opened', 'castes: scout, worker, soldier'],
    ['SCOUT', 'terrain surveyed', 'sources 14 · tools 6'],
    ['SCOUT', 'report filed', 'route A: reuse existing pipeline'],
    ['QUEEN', 'work assigned', 'cells 1 to 6 dispatched'],
    ['WORKER', 'cell 1', 'fragmenting the directive'],
    ['WORKER', 'cell 2', 'pulling source material'],
    ['WORKER', 'cell 3', 'drafting the first pass'],
    ['WORKER', 'cell 4', 'drafting the second pass'],
    ['WORKER', 'cell 5', 'mapping the gaps'],
    ['SOLDIER', 'cell 3 held', 'claim unsupported, torn down'],
    ['crit', 'cell 3 failed', 'sent back to assign'],
    ['QUEEN', 're-assigned', 'cell 3 rerouted with a scope limit'],
    ['WORKER', 'cell 3', 'second attempt, verified sources only'],
    ['SOLDIER', 'cells 1 to 6', 'checks passed'],
    ['QUEEN', 'hive exit', 'result sealed, lessons written to the comb'],
    ['DONE', 'directive complete', 'three routes, verified, delivered']
  ];

  var running = false;

  // the tag is never "crit" — it only marks the failure line red
  function tagOf(d) { return d[0] === 'crit' ? 'SOLDIER' : d[0]; }

  function lineNode(d) {
    var node = document.createElement('div');
    node.className = 'tl' + (d[0] === 'crit' ? ' crit' : '');
    var b = document.createElement('b');
    b.textContent = tagOf(d);
    var msg = document.createElement('span');
    msg.className = 'msg';
    node.appendChild(b);
    node.appendChild(msg);
    return { node: node, msg: msg };
  }

  function idle() {
    if (!traceEl) return;
    traceEl.innerHTML = '';
    var n = document.createElement('div');
    n.className = 'tl caret';
    var b = document.createElement('b');
    b.textContent = 'HIVE';
    var m = document.createElement('span');
    m.className = 'msg';
    m.textContent = 'idle. awaiting directive.';
    n.appendChild(b); n.appendChild(m);
    traceEl.appendChild(n);
    if (noteEl) noteEl.textContent = 'Trace idle. Release the swarm to run it.';
    if (srEl) srEl.textContent = '';
  }

  function typeText(el, text, ms, done) {
    if (reduce) { el.textContent = text; done(); return; }
    var n = 0;
    (function tick() {
      n++;
      el.textContent = text.slice(0, n);
      if (n < text.length) setTimeout(tick, ms); else done();
    })();
  }

  function progress(i) {
    if (!noteEl) return;
    if (i >= SCRIPT.length) {
      noteEl.textContent = 'Directive complete. 6 cells, 1 torn down and rebuilt.';
      return;
    }
    noteEl.textContent = 'Swarm working, ' + i + ' of ' + SCRIPT.length + ' steps.';
  }

  function run() {
    if (running || !traceEl) return;
    running = true;
    if (release) { release.disabled = true; release.setAttribute('aria-busy', 'true'); release.textContent = 'Swarm working'; }
    traceEl.innerHTML = '';
    progress(0);
    var i = 0;

    (function next() {
      if (i >= SCRIPT.length) {
        running = false;
        if (release) {
          release.disabled = false;
          release.removeAttribute('aria-busy');
          release.textContent = 'Run it again';
          release.classList.add('is-done');
          setTimeout(function () { release.classList.remove('is-done'); }, 1200);
        }
        return;
      }
      var d = SCRIPT[i];
      var parts = lineNode(d);
      var soft = d[2] ? document.createElement('span') : null;
      traceEl.appendChild(parts.node);
      traceEl.scrollTop = traceEl.scrollHeight;

      typeText(parts.msg, d[1], 12, function () {
        if (soft) {
          soft.className = 'soft';
          soft.textContent = ' ' + String.fromCharCode(8212) + ' ' + d[2];
          parts.msg.appendChild(soft);
        }
        if (srEl) srEl.textContent = tagOf(d) + ' ' + d[1] + (d[2] ? ', ' + d[2] : '');
        traceEl.scrollTop = traceEl.scrollHeight;
        i++;
        progress(i);
        setTimeout(next, i === 1 ? 0 : 220);
      });
    })();
  }

  idle();
  if (release) release.addEventListener('click', run);

  /* ---------------- form ---------------- */
  var form = document.getElementById('form');
  var status = document.getElementById('formStatus');
  var submit = document.getElementById('submit');

  // only fields that actually exist on this page — the form lives on contact.html
  var FIELDS = [
    { el: document.getElementById('f-name'), wrap: document.getElementById('wrap-name'), err: document.getElementById('err-name'), bad: 'The hive needs a name to answer to.' },
    { el: document.getElementById('f-email'), wrap: document.getElementById('wrap-email'), err: document.getElementById('err-email'), bad: 'A valid email, or the scout cannot reply.' },
    { el: document.getElementById('f-msg'), wrap: document.getElementById('wrap-msg'), err: document.getElementById('err-msg'), bad: 'Give the queen a directive.' }
  ].filter(function (f) { return f.el && f.wrap && f.err; });

  function check(f) {
    var v = f.el.value.trim();
    var ok = !!v && (f.el.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v));
    f.wrap.setAttribute('data-invalid', String(!ok));
    f.el.setAttribute('aria-invalid', String(!ok));
    f.err.textContent = ok ? '' : f.bad;
    return ok;
  }

  FIELDS.forEach(function (f) {
    if (!f.el) return; // already filtered, kept for safety
    f.el.addEventListener('input', function () {
      if (f.wrap.getAttribute('data-invalid') === 'true') check(f);
      if (status && status.getAttribute('data-kind') === 'error') status.textContent = '';
    });
    f.el.addEventListener('blur', function () { if (f.el.value.trim()) check(f); });
  });

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var allOk = FIELDS.map(check).every(Boolean);
      if (!allOk) {
        status.setAttribute('data-kind', 'error');
        status.textContent = 'Fields marked need attention before the swarm will dispatch.';
        var firstBad = FIELDS.filter(function (f) { return f.wrap && f.wrap.getAttribute('data-invalid') === 'true'; })[0];
        if (firstBad) firstBad.el.focus();
        return;
      }
      var name = form.elements.namedItem('name').value.trim();
      var email = form.elements.namedItem('email').value.trim();
      status.setAttribute('data-kind', 'ok');
      status.textContent = 'Directive received, ' + name + '. A scout will reply to ' + email + '.';
      if (submit) { submit.setAttribute('aria-busy', 'true'); submit.disabled = true; }
      setTimeout(function () {
        if (submit) { submit.disabled = false; submit.removeAttribute('aria-busy'); submit.textContent = 'Sent'; }
        form.reset();
      }, 700);
    });
  }
})();