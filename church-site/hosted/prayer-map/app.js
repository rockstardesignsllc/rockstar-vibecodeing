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
      path.addEventListener('click', function () { zoomTo(s.abbr); });
      path.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoomTo(s.abbr); } });
      stateEls[s.abbr] = path;
      g.appendChild(path);
    });
    svg.appendChild(g);
  }

  function setView(v) {
    view = v;
    svg.setAttribute('viewBox', [v.x, v.y, v.w, v.h].join(' '));
    placePins();
  }

  function animateTo(target) {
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
    animateTo(boxView(s.box));
    renderRoll();
  }

  function zoomOut() {
    focusState = '';
    hidePop();
    Object.keys(stateEls).forEach(function (k) { stateEls[k].classList.remove('is-focus'); });
    root.classList.remove('is-zoomed');
    $('back').hidden = true;
    $('title').textContent = 'Praying now across America';
    animateTo(FULL);
    renderRoll();
  }

  /* ── Pins ────────────────────────────────────────────────────── */
  /** Pins at the exact same spot share one marker. */
  function spots() {
    var map = {};
    data.active.forEach(function (pin) {
      var key = pin.x + ',' + pin.y;
      (map[key] = map[key] || { x: pin.x, y: pin.y, label: pin.label, kind: pin.kind, state: pin.state, pins: [] }).pins.push(pin);
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  /** Spots closer than a fingertip on screen merge into one marker that zooms in when tapped. */
  function clusters() {
    var px = stage.clientWidth / view.w, gap = 30, out = [];
    spots().sort(function (a, b) { return b.pins.length - a.pins.length; }).forEach(function (s) {
      for (var i = 0; i < out.length; i++) {
        var c = out[i];
        if (Math.abs(c.x - s.x) * px < gap && Math.abs(c.y - s.y) * px < gap) { c.spots.push(s); return; }
      }
      out.push({ x: s.x, y: s.y, spots: [s] });
    });
    return out;
  }

  function drawPins() {
    pinsLayer.innerHTML = '';
    clusters().forEach(function (c) {
      var count = c.spots.reduce(function (n, s) { return n + s.pins.length; }, 0);
      var one = c.spots.length === 1 ? c.spots[0] : null;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pm-pin pm-pin--' + (one ? one.kind : 'cluster');
      b.setAttribute('data-x', c.x);
      b.setAttribute('data-y', c.y);
      b.setAttribute('aria-label', one ? count + ' praying over ' + one.label : count + ' praying in ' + c.spots.length + ' places nearby. Tap to zoom in.');
      b.innerHTML = '<span aria-hidden="true">🙏</span>' + (count > 1 ? '<b>' + count + '</b>' : '');
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (one) showPop(one, b); else zoomCluster(c);
      });
      pinsLayer.appendChild(b);
    });
    var covered = {};
    data.active.forEach(function (p) { covered[p.state] = true; });
    Object.keys(stateEls).forEach(function (k) { stateEls[k].classList.toggle('is-covered', !!covered[k]); });
    placePins();
  }

  function zoomCluster(c) {
    var xs = c.spots.map(function (s) { return s.x; }), ys = c.spots.map(function (s) { return s.y; });
    var st = c.spots[0].state;
    var same = c.spots.every(function (s) { return s.state === st; });
    if (same && focusState !== st) { zoomTo(st); return; }
    hidePop();
    var box = [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
    var v = boxView(box), min = 14;
    if (v.w < min) { var cx = v.x + v.w / 2, cy = v.y + v.h / 2; v.w = min; v.h = min * FULL.h / FULL.w; v.x = cx - v.w / 2; v.y = cy - v.h / 2; }
    animateTo(v);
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
  }

  function pinLine(p) {
    return '<li><strong>' + esc(p.name) + '</strong> is praying for <em>' + esc(lower(p.focus)) + '</em><span>' + length(p.days) + ' · ' + left(p) + '</span></li>';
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
      return '<li><strong>' + esc(p.name) + '</strong> prayed over ' + esc(p.label) + ' for ' + esc(lower(p.focus)) + '<span>' + length(p.days) + ' · ended ' + ended(p) + '</span></li>';
    }).join('');
  }

  function renderStats() {
    var people = {}, places = {}, st = {};
    data.active.forEach(function (p) { people[p.name + '|' + p.createdAt] = 1; places[p.x + ',' + p.y] = 1; st[p.state] = 1; });
    var set = function (k, v) { var els = document.querySelectorAll('[data-pm-stat="' + k + '"]'); for (var i = 0; i < els.length; i++) els[i].textContent = v; };
    set('people', data.active.length);
    set('places', Object.keys(places).length);
    set('states', Object.keys(st).length);
  }

  function render() { drawPins(); renderPast(); renderRoll(); renderStats(); }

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

  function refreshPlaceField() {
    var k = kind(), abbr = form.state.value, input = form.place, field = $('place-field');
    field.hidden = k === 'state';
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
    if (!form.state.value) return showError('Pick a state.');
    if (!validPlace()) return showError(kind() === 'county' ? 'Pick a county from the list.' : 'Pick a city from the list.');
    if (!focus.length) return showError('Pick what you’re praying for.');
    var button = form.querySelector('.pm-submit');
    button.disabled = true;
    var body = {
      firstName: form.firstName.value, lastName: form.lastName.value, email: form.email.value, phone: form.phone.value,
      kind: kind(), state: form.state.value, place: kind() === 'state' ? '' : form.place.value,
      focus: focus, days: Number(daysEl ? daysEl.value : 7), reminders: form.reminders.checked, website: form.website.value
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
    var place = body.kind === 'state' ? stateByAbbr[body.state].name : body.place + (body.kind === 'county' ? ' County' : '') + ', ' + body.state;
    form.hidden = true;
    $('thanks').hidden = false;
    $('thanks-title').textContent = 'Thank you for praying, ' + body.firstName.trim() + '!';
    $('thanks-text').textContent = result.held
      ? 'We got it. Your pin over ' + place + ' will show up on the map shortly.'
      : 'You’re now praying for ' + lower(body.focus) + ' over ' + place + ' for ' + length(body.days) + '.' + (body.reminders ? ' Watch your inbox for a little reminder each morning.' : '');
    if (result.pin) {
      data.active.unshift(result.pin);
      render();
      zoomTo(result.pin.state);
    }
    $('thanks').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function again() {
    form.reset();
    form.hidden = false;
    $('thanks').hidden = true;
    refreshPlaceField();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── Start ───────────────────────────────────────────────────── */
  function start(map) {
    states = map.states;
    states.forEach(function (s) { stateByAbbr[s.abbr] = s; });
    form.state.innerHTML = '<option value="">Pick a state</option>' + states.map(function (s) { return '<option value="' + s.abbr + '">' + esc(s.name) + '</option>'; }).join('');
    drawStates();
    $('loading').hidden = true;
    loadPins();
    setInterval(loadPins, 60000);
  }

  $('back').addEventListener('click', zoomOut);
  stage.addEventListener('click', function (e) { if (!pop.contains(e.target)) hidePop(); });
  $('past-btn').addEventListener('click', function (e) { e.stopPropagation(); $('past').hidden = !$('past').hidden; });
  $('past-close').addEventListener('click', function () { $('past').hidden = true; });
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawPins, 150); });
  form.addEventListener('submit', submit);
  form.state.addEventListener('change', function () { form.place.value = ''; refreshPlaceField(); if (form.state.value) zoomTo(form.state.value); });
  Array.prototype.forEach.call(form.querySelectorAll('input[name="kind"]'), function (r) { r.addEventListener('change', function () { form.place.value = ''; refreshPlaceField(); }); });
  $('again').addEventListener('click', again);

  fetch(ASSETS + '/prayer-map/map.json').then(function (r) { return r.json(); }).then(start)
    .catch(function () { $('loading').textContent = 'The map didn’t load. Refresh the page to try again.'; });
})();
