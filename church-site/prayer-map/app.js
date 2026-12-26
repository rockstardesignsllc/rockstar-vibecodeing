/* Church. Prayer Map: the live map, the past prayers list and the signup form on /prayer-map. */
(function () {
  'use strict';
  var root = document.querySelector('.pm-board');
  if (!root || root.getAttribute('data-pm-ready')) return;
  root.setAttribute('data-pm-ready', '1');

  var API = root.getAttribute('data-api');
  var ASSETS = root.getAttribute('data-assets');
  var FULL = { x: 0, y: 0, w: 975, h: 610 };
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var DAY = 86400000;
  /** 5 miles in map units (Albers USA at scale 1300: 1300 units per Earth radius of 3,958.8 miles). */
  var COMMUNITY_RADIUS = 5 * 1300 / 3958.8;
  /** How far apart pins that share one place spread out, in map units. */
  var SPREAD = { community: COMMUNITY_RADIUS * 0.8, city: 1.1, county: 2.6, state: 7 };
  /** The closest the map zooms in (narrowest view, in map units). */
  var MIN_W = 9;
  /** Ladies Prayer Night stops being a choice at 7 AM Central, Dec 30 2026. Pins that have it keep it. */
  var LPN_RETIRES_AT = Date.parse('2026-12-30T13:00:00Z');

  var $ = function (sel, scope) { return (scope || document).querySelector('[data-pm-' + sel + ']'); };
  var svg = $('svg'), pinsLayer = $('pins'), pop = $('pop'), stage = $('stage');
  var form = $('form'), errorBox = $('error');

  var states = [];            // [{abbr, name, d, box}]
  var stateByAbbr = {};
  var stateEls = {};
  var data = { active: [], past: [] };
  var view = { x: 0, y: 0, w: 975, h: 610 };
  var focusState = '';
  var placeCache = {};
  var countyCache = {};
  var countyLayer = null, circleLayer = null;
  var zipInfo = null, zipTimer = 0;
  var dragMoved = false;
  var resizeTimer = 0;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function lower(list) {
    var words = list.map(function (f) { return f === 'Ladies Prayer Night' ? 'Ladies Prayer Night' : f.toLowerCase(); });
    if (words.length < 2) return words[0] || '';
    return words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
  }
  function length(days) { return days === 1 ? '1 day' : days === 7 ? '1 week' : days === 31 ? '1 month' : days + ' days'; }
  function left(pin) {
    var ms = pin.endsAt - Date.now();
    if (ms <= 0) return 'finished';
    if (ms < DAY) { var h = Math.max(1, Math.round(ms / 3600000)); return h + (h === 1 ? ' hour' : ' hours') + ' left'; }
    var d = Math.ceil(ms / DAY); return d + (d === 1 ? ' day' : ' days') + ' left';
  }
  /** "prayed 3 days so far" while it runs, "prayed 6 of 7 days" once it's done. */
  function prayedText(pin, done) {
    var n = pin.prayedDays || 0;
    if (!n) return '';
    if (pin.days === 1) return 'prayed 🙏';
    return done ? 'prayed ' + n + ' of ' + pin.days + ' days' : 'prayed ' + n + (n === 1 ? ' day' : ' days') + ' so far';
  }
  function ended(pin) { return new Date(pin.endsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }

  /* ── Map drawing ─────────────────────────────────────────────── */
  function drawStates() {
    var g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'pm-states');
    states.forEach(function (s) {
      var path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', s.d);
      path.setAttribute('class', 'pm-state');
      path.setAttribute('tabindex', '0');
      path.setAttribute('role', 'button');
      path.setAttribute('aria-label', s.name);
      var title = document.createElementNS(SVG_NS, 'title');
      title.textContent = s.name;
      path.appendChild(title);
      path.addEventListener('click', function () { if (!dragMoved && focusState !== s.abbr) zoomTo(s.abbr); });
      path.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoomTo(s.abbr); } });
      stateEls[s.abbr] = path;
      g.appendChild(path);
    });
    svg.appendChild(g);
    countyLayer = document.createElementNS(SVG_NS, 'g');
    countyLayer.setAttribute('class', 'pm-counties');
    svg.appendChild(countyLayer);
    circleLayer = document.createElementNS(SVG_NS, 'g');
    circleLayer.setAttribute('class', 'pm-circles');
    svg.appendChild(circleLayer);
  }

  /** Thin county lines inside the state the map is zoomed into. */
  function drawCounties(abbr) {
    countyLayer.innerHTML = '';
    if (!abbr) return;
    var draw = function (shapes) {
      if (focusState !== abbr) return;
      countyLayer.innerHTML = shapes.map(function (c) { return '<path d="' + c[1] + '"><title>' + esc(c[0]) + '</title></path>'; }).join('');
    };
    if (countyCache[abbr]) { draw(countyCache[abbr]); return; }
    fetch(ASSETS + '/prayer-map/counties/' + abbr + '.json').then(function (r) { return r.json(); })
      .then(function (shapes) { countyCache[abbr] = shapes; draw(shapes); }).catch(function () {});
  }

  function clampView(v) {
    var ratio = FULL.w / FULL.h;
    var w = Math.min(Math.max(v.w, MIN_W), FULL.w), h = w / ratio;
    var cx = v.x + v.w / 2, cy = v.y + v.h / 2;
    cx = Math.min(Math.max(cx, 0), FULL.w);
    cy = Math.min(Math.max(cy, 0), FULL.h);
    if (w >= FULL.w) { cx = FULL.w / 2; cy = FULL.h / 2; }
    return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
  }

  function setView(v) {
    view = v;
    /* Zoomed in, one finger moves the map instead of the page. Zoomed all the way out, the page scrolls as usual. */
    stage.classList.toggle('is-pannable', v.w < FULL.w - 0.5);
    svg.setAttribute('viewBox', [v.x, v.y, v.w, v.h].join(' '));
    placePins();
  }

  function animateTo(target) {
    target = clampView(target);
    var from = { x: view.x, y: view.y, w: view.w, h: view.h };
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setView(target); drawPins(); return; }
    var start = null;
    function step(t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / 650);
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      setView({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e });
      if (k < 1) requestAnimationFrame(step); else drawPins();
    }
    requestAnimationFrame(step);
  }

  function boxView(box) {
    var pad = 0.12;
    var w = Math.max(box[2] - box[0], 1) * (1 + pad * 2), h = Math.max(box[3] - box[1], 1) * (1 + pad * 2);
    var ratio = FULL.w / FULL.h;
    if (w / h > ratio) h = w / ratio; else w = h * ratio;
    if (box[2] - box[0] > 20 || box[3] - box[1] > 20) { w = Math.max(w, 120); h = w / ratio; }
    var cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
    return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
  }

  function zoomTo(abbr) {
    var s = stateByAbbr[abbr];
    if (!s) return;
    focusState = abbr;
    hidePop();
    Object.keys(stateEls).forEach(function (k) { stateEls[k].classList.toggle('is-focus', k === abbr); });
    root.classList.add('is-zoomed');
    $('back').hidden = false;
    $('title').textContent = 'Praying now in ' + s.name;
    drawCounties(abbr);
    animateTo(boxView(s.box));
    renderRoll();
  }

  function zoomOut() {
    focusState = '';
    hidePop();
    Object.keys(stateEls).forEach(function (k) { stateEls[k].classList.remove('is-focus'); });
    root.classList.remove('is-zoomed');
    $('back').hidden = true;
    drawCounties('');
    $('title').textContent = 'Praying now across America';
    animateTo(FULL);
    renderRoll();
  }

  /* ── Pins ────────────────────────────────────────────────────── */
  /**
   * Every person gets their own little pin. People praying over the same place spread out around it in a
   * sunflower pattern (oldest in the middle), so ten people praying over Sparta show as ten pins across Sparta.
   * Community pins stay inside their 5 mile circle.
   */
  function marks() {
    var groups = {};
    data.active.forEach(function (pin) {
      var key = pin.kind + '|' + pin.x + ',' + pin.y;
      (groups[key] = groups[key] || []).push(pin);
    });
    var out = [];
    Object.keys(groups).forEach(function (key) {
      var list = groups[key].slice().sort(function (a, b) { return a.createdAt - b.createdAt; });
      var spread = SPREAD[list[0].kind] || 1;
      list.forEach(function (pin, i) {
        var r = list.length === 1 ? 0 : spread * Math.sqrt((i + 0.5) / list.length);
        var a = i * 2.39996323;
        out.push({ x: pin.x + r * Math.cos(a), y: pin.y + r * Math.sin(a), pin: pin });
      });
    });
    return out;
  }

  /** Pins closer than a fingertip on screen merge into one numbered pin that zooms in when tapped. */
  function clusters() {
    var px = stage.clientWidth / view.w, gap = 16, out = [];
    marks().forEach(function (m) {
      for (var i = 0; i < out.length; i++) {
        var c = out[i];
        if (Math.abs(c.x - m.x) * px < gap && Math.abs(c.y - m.y) * px < gap) { c.marks.push(m); return; }
      }
      out.push({ x: m.x, y: m.y, marks: [m] });
    });
    return out;
  }

  /** Place names under the pins once the map is zoomed in close, so you can tell which town is which. */
  function placeLabels() {
    var seen = {}, placed = [], px = stage.clientWidth / view.w;
    data.active.forEach(function (p) {
      if (p.kind === 'state' || seen[p.label]) return;
      seen[p.label] = 1;
      var drop = p.kind === 'community' ? COMMUNITY_RADIUS : SPREAD[p.kind] || 1;
      var sx = p.x * px, sy = (p.y + drop) * px;
      if (placed.some(function (q) { return Math.abs(q[0] - sx) < 110 && Math.abs(q[1] - sy) < 24; })) return;
      placed.push([sx, sy]);
      var el = document.createElement('span');
      el.className = 'pm-place-label';
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('data-x', p.x);
      el.setAttribute('data-y', p.y + drop);
      el.textContent = p.kind === 'community' ? p.label.replace(/, [A-Z]{2} /, ' ') + ' area' : p.label.replace(/, [A-Z]{2}$/, '');
      pinsLayer.appendChild(el);
    });
  }

  /** The 5 mile circle behind each community pin. */
  function drawCircles() {
    var seen = {}, html = '';
    data.active.forEach(function (p) {
      if (p.kind !== 'community' || seen[p.x + ',' + p.y]) return;
      seen[p.x + ',' + p.y] = 1;
      html += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + COMMUNITY_RADIUS.toFixed(3) + '"><title>' + esc(p.label) + ' · 5 mile radius</title></circle>';
    });
    circleLayer.innerHTML = html;
  }

  function drawPins() {
    pinsLayer.innerHTML = '';
    clusters().forEach(function (c) {
      var one = c.marks.length === 1 ? c.marks[0].pin : null;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pm-pin pm-pin--' + (one ? one.kind : 'cluster');
      b.setAttribute('data-x', c.x);
      b.setAttribute('data-y', c.y);
      b.setAttribute('aria-label', one ? one.name + ' is praying over ' + one.label : c.marks.length + ' people praying here. Tap to zoom in.');
      b.innerHTML = '<span aria-hidden="true">🙏</span>' + (one ? '' : '<b>' + c.marks.length + '</b>');
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (dragMoved) return;
        if (one) showPop({ label: one.label, pins: [one] }, b); else zoomCluster(c);
      });
      pinsLayer.appendChild(b);
    });
    if (view.w < 40) placeLabels();
    var covered = {};
    data.active.forEach(function (p) { covered[p.state] = true; });
    Object.keys(stateEls).forEach(function (k) { stateEls[k].classList.toggle('is-covered', !!covered[k]); });
    drawCircles();
    placePins();
  }

  function zoomCluster(c) {
    var xs = c.marks.map(function (m) { return m.x; }), ys = c.marks.map(function (m) { return m.y; });
    var st = c.marks[0].pin.state;
    var same = c.marks.every(function (m) { return m.pin.state === st; });
    if (same && focusState !== st && view.w > 200) { zoomTo(st); return; }
    hidePop();
    var box = [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
    var v = boxView(box);
    if (v.w > view.w / 2) v = { x: c.x - view.w / 4, y: c.y - view.h / 4, w: view.w / 2, h: view.h / 2 };
    animateTo(v);
  }

  /* ── Zoom buttons, dragging and pinching ─────────────────────── */
  function zoomBy(factor, cx, cy) {
    hidePop();
    if (cx === undefined) { cx = view.x + view.w / 2; cy = view.y + view.h / 2; }
    var w = view.w / factor, h = view.h / factor;
    var fx = (cx - view.x) / view.w, fy = (cy - view.y) / view.h;
    var target = { x: cx - fx * w, y: cy - fy * h, w: w, h: h };
    if (target.w >= FULL.w && focusState) { zoomOut(); return; }
    animateTo(target);
  }

  function updateZoomButtons() {
    var zin = $('zoom-in'), zout = $('zoom-out');
    if (zin) zin.disabled = view.w <= MIN_W + 0.01;
    if (zout) zout.disabled = view.w >= FULL.w - 0.01 && !focusState;
  }

  /** Map units under a point on screen. */
  function toMap(clientX, clientY) {
    var r = stage.getBoundingClientRect();
    return { x: view.x + (clientX - r.left) / r.width * view.w, y: view.y + (clientY - r.top) / r.height * view.h };
  }

  function wireGestures() {
    var pointers = {}, startView = null, startDist = 0, startMid = null, startPt = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('.pm-pop, .pm-past, .pm-past-btn, .pm-zoom')) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      startView = { x: view.x, y: view.y, w: view.w, h: view.h };
      var ids = Object.keys(pointers);
      if (ids.length === 1) { startPt = { x: e.clientX, y: e.clientY }; dragMoved = false; }
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        startDist = Math.hypot(a.x - b.x, a.y - b.y);
        startMid = toMap((a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers), r = stage.getBoundingClientRect();
      if (ids.length === 1 && startPt) {
        e.preventDefault();
        var dx = e.clientX - startPt.x, dy = e.clientY - startPt.y;
        if (!dragMoved && Math.hypot(dx, dy) < 6) return;
        if (startView.w >= FULL.w) return;
        if (!dragMoved && stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } }
        dragMoved = true;
        hidePop();
        setView(clampView({ x: startView.x - dx / r.width * startView.w, y: startView.y - dy / r.height * startView.h, w: startView.w, h: startView.h }));
      } else if (ids.length === 2 && startDist) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var scale = Math.hypot(a.x - b.x, a.y - b.y) / startDist;
        var w = startView.w / scale, h = startView.h / scale;
        var mx = ((a.x + b.x) / 2 - r.left) / r.width, my = ((a.y + b.y) / 2 - r.top) / r.height;
        dragMoved = true;
        hidePop();
        setView(clampView({ x: startMid.x - mx * w, y: startMid.y - my * h, w: w, h: h }));
      }
    });
    var end = function (e) {
      if (!pointers[e.pointerId]) return;
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length === 0) {
        if (dragMoved) { drawPins(); setTimeout(function () { dragMoved = false; }, 0); }
        startPt = null; startDist = 0;
      }
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      var p = toMap(e.clientX, e.clientY);
      zoomBy(e.deltaY < 0 ? 1.5 : 1 / 1.5, p.x, p.y);
    }, { passive: false });
  }

  function placePins() {
    var nodes = pinsLayer.children;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var x = (Number(n.getAttribute('data-x')) - view.x) / view.w * 100;
      var y = (Number(n.getAttribute('data-y')) - view.y) / view.h * 100;
      n.style.left = x + '%';
      n.style.top = y + '%';
      n.style.visibility = x < -2 || x > 102 || y < -2 || y > 102 ? 'hidden' : 'visible';
    }
    if (!pop.hidden && pop._anchor) positionPop(pop._anchor);
    updateZoomButtons();
  }

  function pinLine(p) {
    return '<li><strong>' + esc(p.name) + '</strong> is praying for <em>' + esc(lower(p.focus)) + '</em><span>' + (p.focus.indexOf('Ladies Prayer Night') > -1 ? 'Ladies Prayer Night · Dec 29' : length(p.days) + ' · ' + left(p)) + (p.prayedDays ? ' · ' + prayedText(p, false) : '') + '</span></li>';
  }

  function showPop(g, anchor) {
    pop.innerHTML = '<button type="button" class="pm-pop__close" aria-label="Close">&times;</button>' +
      '<p class="pm-pop__place">🙏 ' + esc(g.label) + '</p><ul>' + g.pins.map(pinLine).join('') + '</ul>';
    pop.hidden = false;
    pop._anchor = anchor;
    pop.querySelector('.pm-pop__close').addEventListener('click', hidePop);
    positionPop(anchor);
  }

  function positionPop(anchor) {
    var s = stage.getBoundingClientRect(), a = anchor.getBoundingClientRect();
    var x = a.left - s.left + a.width / 2, y = a.top - s.top;
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.min(Math.max(8, x - w / 2), s.width - w - 8);
    var top = y - h - 10 < 8 ? y + a.height + 10 : y - h - 10;
    pop.style.left = left + 'px';
    pop.style.top = Math.min(Math.max(8, top), Math.max(8, s.height - h - 8)) + 'px';
  }

  function hidePop() { pop.hidden = true; pop._anchor = null; }

  /* ── Lists and stats ─────────────────────────────────────────── */
  function renderRoll() {
    var roll = $('roll');
    if (!focusState) { roll.hidden = true; return; }
    var list = data.active.filter(function (p) { return p.state === focusState; });
    roll.hidden = false;
    $('roll-title').textContent = list.length ? 'Who’s praying in ' + stateByAbbr[focusState].name : 'Nobody’s praying over ' + stateByAbbr[focusState].name + ' yet. Could it be you?';
    $('roll-list').innerHTML = list.map(function (p) {
      return '<li><span class="pm-roll__place">' + esc(p.label) + '</span>' + pinLine(p).replace(/^<li>|<\/li>$/g, '') + '</li>';
    }).join('');
  }

  function renderPast() {
    $('past-count').textContent = data.past.length;
    $('past-btn').hidden = data.past.length === 0;
    $('past-list').innerHTML = data.past.map(function (p) {
      return '<li><strong>' + esc(p.name) + '</strong> prayed over ' + esc(p.label) + ' for ' + esc(lower(p.focus)) + '<span>' + length(p.days) + ' · ended ' + ended(p) + (p.prayedDays ? ' · ' + prayedText(p, true) : '') + '</span></li>';
    }).join('');
  }

  function renderStats() {
    var people = {}, places = {}, st = {};
    data.active.forEach(function (p) { people[p.name + '|' + p.createdAt] = 1; places[p.kind + p.x + ',' + p.y] = 1; st[p.state] = 1; });
    var set = function (k, v) { var els = document.querySelectorAll('[data-pm-stat="' + k + '"]'); for (var i = 0; i < els.length; i++) els[i].textContent = v; };
    set('people', data.active.length);
    set('places', Object.keys(places).length);
    set('states', Object.keys(st).length);
  }

  /** The "last month" blurb. It stays hidden until a finished month has prayer on it. */
  function renderMonth(m) {
    var box = $('month');
    if (!m) { box.hidden = true; return; }
    var month = m.label.replace(/ \d{4}$/, '');
    var plural = function (n, one, many) { return n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many); };
    var over = plural(m.places, 'place', 'places') + ' in ' + plural(m.states, 'state', 'states');
    $('month-text').textContent = m.prayers
      ? 'In ' + month + ', ' + plural(m.people, 'person', 'people') + ' prayed ' + plural(m.prayers, 'time', 'times') + ' over ' + over + '.'
      : 'In ' + month + ', ' + plural(m.people, 'person', 'people') + ' committed to pray over ' + over + '.';
    box.hidden = false;
  }

  function render() { drawPins(); renderPast(); renderRoll(); renderStats(); renderMonth(data.lastMonth); }

  function loadPins() {
    return fetch(API + '/api/pins').then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.active) { data = d; render(); }
    }).catch(function () {});
  }

  /* ── Form ────────────────────────────────────────────────────── */
  function kind() { var c = form.querySelector('input[name="kind"]:checked'); return c ? c.value : 'city'; }

  function loadPlaces(abbr) {
    if (placeCache[abbr]) return Promise.resolve(placeCache[abbr]);
    return fetch(API + '/api/places/' + abbr).then(function (r) { return r.json(); }).then(function (d) { placeCache[abbr] = d; return d; });
  }

  /** Looks up the ZIP code typed for a community pin and shows the town it belongs to. */
  function checkZip() {
    var zip = form.zip.value.replace(/\D/g, '').slice(0, 5), note = $('zip-note');
    zipInfo = null;
    if (zip.length < 5) { note.textContent = 'We’ll cover about 5 miles around it.'; return Promise.resolve(null); }
    note.textContent = 'Finding ' + zip + '…';
    return fetch(API + '/api/zip/' + zip).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (form.zip.value.replace(/\D/g, '').slice(0, 5) !== zip) return zipInfo;
      zipInfo = d;
      note.textContent = d ? '🙏 ' + d.city + ', ' + d.state + ' and about 5 miles around it.' : 'We couldn’t find that ZIP code. Please check it.';
      if (d) { form.state.value = d.state; if (focusState !== d.state) zoomTo(d.state); }
      return d;
    }).catch(function () { note.textContent = 'We couldn’t look that up. Check your connection.'; return null; });
  }

  var savedKind = '';

  function ladiesPicked() {
    var box = form.querySelector('input[name="focus"][value="Ladies Prayer Night"]');
    return !!box && box.checked;
  }

  /** Ladies Prayer Night is always a community pin for the night of Dec 29: ZIP required, no length or reminder choices. */
  function syncLadies() {
    var on = ladiesPicked();
    var radio = function (v) { return form.querySelector('input[name="kind"][value="' + v + '"]'); };
    if (on && !savedKind) savedKind = kind();
    if (on) radio('community').checked = true;
    else if (savedKind) { radio(savedKind).checked = true; savedKind = ''; }
    $('kind-field').hidden = on;
    $('days-field').hidden = on;
    $('reminders-field').hidden = on;
    $('ladies-note').hidden = !on;
    refreshPlaceField();
  }

  function refreshPlaceField() {
    var k = kind(), abbr = form.state.value, input = form.place, field = $('place-field');
    $('zip-field').hidden = k !== 'community';
    $('state-row').hidden = k === 'community';
    field.hidden = k === 'state' || k === 'community';
    if (k === 'community') return;
    $('place-label').textContent = k === 'county' ? 'County' : 'City';
    var list = document.getElementById('pm-place-list');
    list.innerHTML = '';
    if (k === 'state') return;
    if (!abbr) { input.disabled = true; input.placeholder = 'Pick a state first'; return; }
    input.disabled = true;
    input.placeholder = 'Loading…';
    loadPlaces(abbr).then(function (d) {
      if (form.state.value !== abbr || kind() !== k) return;
      var names = k === 'county' ? d.counties : d.cities.map(function (c) { return c.name; });
      list.innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
      input.disabled = false;
      input.placeholder = k === 'county' ? 'Start typing a county' : 'Start typing a city';
    }).catch(function () { input.placeholder = 'Could not load places. Try again.'; });
  }

  function validPlace() {
    var k = kind();
    if (k === 'state') return true;
    if (k === 'community') return !!zipInfo;
    var d = placeCache[form.state.value];
    if (!d) return false;
    var v = form.place.value.trim().toLowerCase();
    var names = k === 'county' ? d.counties : d.cities.map(function (c) { return c.name; });
    for (var i = 0; i < names.length; i++) if (names[i].toLowerCase() === v) { form.place.value = names[i]; return true; }
    return false;
  }

  function showError(msg) { errorBox.textContent = msg; errorBox.hidden = !msg; }

  function submit(e) {
    e.preventDefault();
    showError('');
    var focus = Array.prototype.map.call(form.querySelectorAll('input[name="focus"]:checked'), function (c) { return c.value; });
    var daysEl = form.querySelector('input[name="days"]:checked');
    if (!form.firstName.value.trim() || !form.lastName.value.trim()) return showError('Please add your first and last name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.value.trim())) return showError('Please check your email address.');
    if (form.phone.value.replace(/\D/g, '').length < 10) return showError('Please add a 10 digit phone number.');
    if (kind() === 'community') {
      if (!zipInfo) return checkZip().then(function (d) { if (d) submit(e); else showError('Please add a real 5 digit ZIP code.'); });
    } else {
      if (!form.state.value) return showError('Pick a state.');
      if (!validPlace()) return showError(kind() === 'county' ? 'Pick a county from the list.' : 'Pick a city from the list.');
    }
    if (!focus.length) return showError('Pick what you’re praying for.');
    var button = form.querySelector('.pm-submit');
    button.disabled = true;
    var body = {
      firstName: form.firstName.value, lastName: form.lastName.value, email: form.email.value, phone: form.phone.value,
      kind: kind(), state: kind() === 'community' ? zipInfo.state : form.state.value,
      place: kind() === 'state' ? '' : kind() === 'community' ? zipInfo.zip : form.place.value,
      focus: focus, days: ladiesPicked() ? 1 : Number(daysEl ? daysEl.value : 7), reminders: !ladiesPicked() && form.reminders.checked, website: form.website.value
    };
    fetch(API + '/api/pins', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        button.disabled = false;
        if (!res.ok) return showError(res.d.error || 'Something went wrong. Please try again.');
        thanks(body, res.d);
      })
      .catch(function () { button.disabled = false; showError('We couldn’t reach the map. Check your connection and try again.'); });
  }

  function thanks(body, result) {
    var place = body.kind === 'state' ? stateByAbbr[body.state].name
      : body.kind === 'community' ? 'the ' + zipInfo.city + ', ' + zipInfo.state + ' community'
      : body.place + (body.kind === 'county' ? ' County' : '') + ', ' + body.state;
    form.hidden = true;
    $('thanks').hidden = false;
    $('thanks-title').textContent = 'Thank you for praying, ' + body.firstName.trim() + '!';
    $('thanks-text').textContent = ladiesPicked() && !result.held
      ? 'You’re on the list for Ladies Prayer Night! Your prayers cover about 5 miles around ' + zipInfo.city + ', ' + zipInfo.state + ', and your pin stays on the map through the night of December 29.'
      : result.held
      ? 'We got it. Your pin over ' + place + ' will show up on the map shortly.'
      : 'You’re now praying for ' + lower(body.focus) + ' over ' + place + ' for ' + length(body.days) + '.' + (body.reminders ? ' Watch your inbox for a little reminder each morning.' : '');
    if (result.pin) {
      data.active.unshift(result.pin);
      render();
      zoomTo(result.pin.state);
      if (result.pin.kind !== 'state') {
        var near = result.pin.kind === 'community' ? 14 : 24;
        setTimeout(function () { animateTo({ x: result.pin.x - near / 2, y: result.pin.y - near * FULL.h / FULL.w / 2, w: near, h: near * FULL.h / FULL.w }); }, 700);
      }
    }
    $('thanks').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function again() {
    form.reset();
    zipInfo = null;
    savedKind = '';
    $('zip-note').textContent = 'We’ll cover about 5 miles around it.';
    form.hidden = false;
    syncLadies();
    $('thanks').hidden = true;
    refreshPlaceField();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── Links from the emails ───────────────────────────────────── */
  var params = new URLSearchParams(location.search);

  /** Drops the email's query values from the address bar so a reload or a shared link doesn't repeat them. */
  function cleanUrl(keys) {
    var url = new URL(location.href);
    keys.forEach(function (k) { url.searchParams.delete(k); });
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  /** "healing and schools over Sparta, TN": what one counted prayer was for and where, from the pin on the map. */
  function prayedFor(result) {
    var pin = data.active.concat(data.past).filter(function (p) { return p.id === result.id; })[0];
    var place = result.label.replace(/^(.*) \d{5}$/, 'the $1 community');
    return (pin && pin.focus.length ? lower(pin.focus) + ' over ' : '') + place;
  }

  /** The thank you after a prayer is counted: every place and focus they prayed for, then how the commitment is going. */
  function prayedThanks(results) {
    var parts = results.map(prayedFor);
    var list = parts.length < 3 ? parts.join(' and for ') : parts.slice(0, -1).join(', for ') + ' and for ' + parts[parts.length - 1];
    var thanks = 'Thanks for praying for ' + list + ' today!';
    var r = results[0];
    if (results.length > 1 || r.days === 1) return thanks;
    return thanks + (r.counted ? '' : ' Today’s prayer was already counted.') + ' That’s day ' + r.day + ' of ' + r.days + ', and you’ve prayed ' + r.prayedDays + (r.prayedDays === 1 ? ' day' : ' days') + ' so far.';
  }

  /** "I prayed today" from the reminder email. The page posts it, so email link checkers can't count a prayer. */
  function countPrayer(token) {
    var box = $('prayed'), text = $('prayed-text');
    box.hidden = false;
    text.textContent = 'Counting your prayer…';
    fetch(API + '/api/prayed', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: token }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) { text.textContent = d.error || 'We couldn’t count that one. Thank you for praying!'; return; }
        text.textContent = 'Thank you for praying today!';
        loadPins().then(function () { text.textContent = prayedThanks(d.results); });
      })
      .catch(function () { text.textContent = 'We couldn’t reach the map. Try the button in your email again in a minute.'; });
  }

  /** "Want to pray again?" from the wrap up email: fills in the same place, focus and length. */
  function prefillAgain() {
    var k = params.get('kind'), st = (params.get('state') || '').toUpperCase(), place = params.get('place') || '';
    var radio = form.querySelector('input[name="kind"][value="' + k + '"]');
    if (radio) radio.checked = true;
    if (stateByAbbr[st]) form.state.value = st;
    (params.get('focus') || '').split(',').forEach(function (f) {
      var box = form.querySelector('input[name="focus"][value="' + f.replace(/"/g, '') + '"]');
      if (box) box.checked = true;
    });
    var days = form.querySelector('input[name="days"][value="' + (params.get('days') || '').replace(/\D/g, '') + '"]');
    if (days) days.checked = true;
    refreshPlaceField();
    if (k === 'community') { form.zip.value = place.replace(/\D/g, '').slice(0, 5); checkZip(); }
    else if (k === 'city' || k === 'county') form.place.value = place;
    syncLadies();
    if (stateByAbbr[st]) zoomTo(st);
    $('again-note').hidden = false;
    cleanUrl(['again', 'kind', 'state', 'place', 'focus', 'days']);
  }

  /* ── Start ───────────────────────────────────────────────────── */
  function start(map) {
    states = map.states;
    states.forEach(function (s) { stateByAbbr[s.abbr] = s; });
    form.state.innerHTML = '<option value="">Pick a state</option>' + states.map(function (s) { return '<option value="' + s.abbr + '">' + esc(s.name) + '</option>'; }).join('');
    drawStates();
    wireGestures();
    $('loading').hidden = true;
    if (params.get('again')) prefillAgain();
    loadPins();
    setInterval(loadPins, 60000);
  }

  /* The page always opens at the top. Browsers otherwise put a reloaded page back where it was, often down at the form. */
  if (!location.hash) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    var touched = false;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, function () { touched = true; }, { passive: true, once: true }); });
    var backToTop = function () { if (!touched && window.scrollY > 0 && !location.hash) window.scrollTo(0, 0); };
    window.addEventListener('load', backToTop);
    [300, 1000, 2500].forEach(function (ms) { setTimeout(backToTop, ms); });
  }

  if (params.get('prayed')) { countPrayer(params.get('prayed')); cleanUrl(['prayed']); }
  $('prayed-close').addEventListener('click', function () { $('prayed').hidden = true; });
  $('back').addEventListener('click', zoomOut);
  $('zoom-in').addEventListener('click', function (e) { e.stopPropagation(); zoomBy(2); });
  $('zoom-out').addEventListener('click', function (e) { e.stopPropagation(); zoomBy(0.5); });
  $('zoom-home').addEventListener('click', function (e) { e.stopPropagation(); zoomOut(); });
  form.zip.addEventListener('input', function () { clearTimeout(zipTimer); zipTimer = setTimeout(checkZip, 300); });
  if (Date.now() >= LPN_RETIRES_AT) {
    var lpn = form.querySelector('input[name="focus"][value="Ladies Prayer Night"]');
    if (lpn) lpn.closest('label').remove();
  }
  stage.addEventListener('click', function (e) { if (!pop.contains(e.target)) hidePop(); });
  $('past-btn').addEventListener('click', function (e) { e.stopPropagation(); $('past').hidden = !$('past').hidden; });
  $('past-close').addEventListener('click', function () { $('past').hidden = true; });
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawPins, 150); });
  form.addEventListener('submit', submit);
  form.state.addEventListener('change', function () { form.place.value = ''; refreshPlaceField(); if (form.state.value) zoomTo(form.state.value); });
  Array.prototype.forEach.call(form.querySelectorAll('input[name="kind"]'), function (r) { r.addEventListener('change', function () { form.place.value = ''; refreshPlaceField(); }); });
  Array.prototype.forEach.call(form.querySelectorAll('input[name="focus"]'), function (box) { box.addEventListener('change', syncLadies); });
  $('again').addEventListener('click', again);

  fetch(ASSETS + '/prayer-map/map.json').then(function (r) { return r.json(); }).then(start)
    .catch(function () { $('loading').textContent = 'The map didn’t load. Refresh the page to try again.'; });
})();
