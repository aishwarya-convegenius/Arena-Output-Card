// Registered now (before saa-kit.js loads) so this page's own gate message runs before the
// kit's shared Next lock; the check itself is set up on DOMContentLoaded below.
document.addEventListener('click', function (e) { if (window.__mc2Gate) { window.__mc2Gate(e); } }, true);

var ARENA_LABEL = { work: 'Work or trade', study: 'Study', life: 'Life admin' };
window.__mc2Arena = '';

// The card text is read once, before the kit layer changes the slides, so the printed card
// always uses the same words as the screen.
var CARD_DATA = { work: [], study: [], life: [] };
document.addEventListener('DOMContentLoaded', function () {
  Object.keys(CARD_DATA).forEach(function (a) {
    var page = document.querySelector('.page[data-role="outputs"][data-arena="' + a + '"]');
    if (!page) { return; }
    Array.prototype.forEach.call(page.querySelectorAll('.saa-cards .saa-card'), function (c) {
      var f = c.querySelector('.saa-front'), b = c.querySelector('.saa-back');
      CARD_DATA[a].push({ name: f ? f.textContent.trim() : '', text: b ? b.textContent.trim() : '' });
    });
  });
});

// Slide deck. Slides marked data-arena show only for the chosen arena, so each learner sees 9
// slides. Before an arena is chosen the counter already says "of 9".
document.addEventListener('DOMContentLoaded', function () {
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  var backBtn = document.getElementById('deck-back');
  var nextBtn = document.getElementById('deck-next');
  var restartBtn = document.getElementById('deck-restart');
  var dotsWrap = document.getElementById('deck-dots');
  var count = document.getElementById('deck-count');
  var cur = pages[0];

  function inPath(p) {
    var a = p.getAttribute('data-arena');
    return !a || a === window.__mc2Arena;
  }
  function path() { return pages.filter(inPath); }
  function shownTotal() {
    var n = path().length;
    return window.__mc2Arena ? n : n + 3; // 3 slides depend on the arena
  }

  function drawDots(idx, total) {
    while (dotsWrap.firstChild) { dotsWrap.removeChild(dotsWrap.firstChild); }
    for (var i = 0; i < total; i++) {
      var d = document.createElement('span');
      d.className = 'progress-dot' + (i < idx ? ' done' : '') + (i === idx ? ' active' : '');
      dotsWrap.appendChild(d);
    }
  }

  function showPage(p) {
    cur = p;
    var list = path();
    var idx = list.indexOf(p);
    var total = shownTotal();
    pages.forEach(function (page) {
      var on = page === p;
      page.hidden = !on;
      page.classList.toggle('active', on);
    });
    drawDots(idx, total);
    count.textContent = (idx + 1) + ' / ' + total;
    backBtn.classList.toggle('is-hidden', idx === 0);
    backBtn.disabled = idx === 0;
    var last = idx === list.length - 1;
    nextBtn.hidden = last;
    restartBtn.hidden = !last;
    window.scrollTo(0, 0);
  }
  window.__mc2Refresh = function () { showPage(cur); };

  backBtn.addEventListener('click', function () {
    var list = path(), i = list.indexOf(cur);
    if (i > 0) { showPage(list[i - 1]); }
  });
  nextBtn.addEventListener('click', function () {
    var list = path(), i = list.indexOf(cur);
    if (i < list.length - 1) { showPage(list[i + 1]); }
  });
  // Start over: a clean reload clears every answer and every finished activity
  restartBtn.addEventListener('click', function () { window.__mc2Leaving = true; location.reload(); });

  showPage(pages[0]);
});

// Slide 2: choose one arena (radio cards). The choice is shown again on the next slides.
document.addEventListener('DOMContentLoaded', function () {
  var choices = Array.prototype.slice.call(document.querySelectorAll('.mc2-choice'));
  var names = [document.getElementById('mc2-arena-name'), document.getElementById('mc2-arena-name-2')];
  choices.forEach(function (c) {
    c.addEventListener('click', function () {
      choices.forEach(function (o) { o.classList.remove('selected'); o.setAttribute('aria-checked', 'false'); });
      c.classList.add('selected');
      c.setAttribute('aria-checked', 'true');
      window.__mc2Arena = c.getAttribute('data-arena');
      names.forEach(function (n) { if (n) { n.textContent = ARENA_LABEL[window.__mc2Arena]; } });
      if (window.__mc2Refresh) { window.__mc2Refresh(); }
    });
  });
});

// Gates for the slides that are not kits (arena choice and fill-your-card). Each gate is a
// .saa-kit-style line, so Next locks and looks locked the same way as on the kit screens.
document.addEventListener('DOMContentLoaded', function () {
  var gates = Array.prototype.slice.call(document.querySelectorAll('.ga-gate[data-gate]'));
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function words(s) { return s.split(/\s+/).filter(function (w) { return /\w/.test(w); }).length; }
  function ok(g) {
    var kind = g.getAttribute('data-gate');
    if (kind === 'arena') { return !!window.__mc2Arena; }
    if (kind === 'card') { return ['oc-out', 'oc-source', 'oc-nums', 'oc-decide'].every(function (id) { return words(val(id)) >= 3; }); }
    return true;
  }
  function refresh() {
    gates.forEach(function (g) {
      var d = ok(g);
      if (d !== g.classList.contains('is-done')) {
        g.classList.toggle('is-done', d);
        if (d) { g.removeAttribute('data-saa-locked'); } else { g.setAttribute('data-saa-locked', ''); }
        if (d) { g.textContent = ''; try { g.dispatchEvent(new CustomEvent('saa:done', { bubbles: true })); } catch (e) {} }
      }
    });
  }
  document.addEventListener('input', refresh);
  document.addEventListener('click', function () { setTimeout(refresh, 0); });
  // runs before the kit's own Next lock (registered at the top of this file)
  window.__mc2Gate = function (e) {
    var b = e.target.closest && e.target.closest('#deck-next');
    if (!b) { return; }
    refresh();
    var g = gates.filter(function (x) { return !x.classList.contains('is-done') && x.offsetParent !== null; })[0];
    if (!g) { return; }
    e.preventDefault(); e.stopImmediatePropagation();
    g.textContent = g.getAttribute('data-msg');
    g.classList.remove('ga-shake'); void g.offsetWidth; g.classList.add('ga-shake');
    var f = g.closest('.page').querySelector('textarea, .mc2-choice');
    if (f && g.getAttribute('data-gate') !== 'arena') {
      var empty = Array.prototype.filter.call(g.closest('.page').querySelectorAll('textarea'), function (t) { return words(t.value) < 3; })[0] || f;
      try { empty.focus({ preventScroll: false }); } catch (x) { empty.focus(); }
    }
  };
  refresh();

  // last slide: when the last question is right, say that the card is finished
  var last = document.querySelector('.mc2-last');
  if (last) {
    last.addEventListener('saa:done', function () {
      var w = last.querySelector('.saa-k-why');
      if (w && w.textContent.indexOf('You have finished') < 0) { w.textContent = w.textContent + ' You have finished this card. Well done.'; }
    });
  }

  // typed work is lost on a refresh: ask first
  window.addEventListener('beforeunload', function (e) {
    if (window.__mc2Leaving) { return; }
    var typed = Array.prototype.some.call(document.querySelectorAll('textarea'), function (t) { return t.value.trim(); });
    if (typed) { e.preventDefault(); e.returnValue = ''; }
  });
});

// Print card: a light, printer-friendly copy of the learner's card is built from the screen
// text and the learner's own lines. Only #print-sheet shows when printing.
document.addEventListener('DOMContentLoaded', function () {
  var sheet = document.getElementById('print-sheet');
  var btn = document.getElementById('print-card');
  var msg = document.getElementById('print-msg');
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }
  function parts(text) {
    // "Source: x. Numbers: y. You decide: z." -> three short rows
    var out = [], re = /(Source|Numbers|You decide):\s*/g, m, last = null;
    var idx = [];
    while ((m = re.exec(text))) { idx.push({ k: m[1], s: m.index, e: re.lastIndex }); }
    if (!idx.length) { return [{ k: '', v: text }]; }
    idx.forEach(function (x, i) {
      var end = i + 1 < idx.length ? idx[i + 1].s : text.length;
      out.push({ k: x.k, v: text.slice(x.e, end).trim() });
    });
    return out;
  }
  function row(k, v, filled) {
    var r = el('div', 'pc-row');
    r.appendChild(el('span', 'pc-k', k));
    r.appendChild(el('span', 'pc-v' + (filled ? ' pc-mine' : ''), v));
    return r;
  }
  function build() {
    var a = window.__mc2Arena || 'work';
    while (sheet.firstChild) { sheet.removeChild(sheet.firstChild); }
    var card = el('div', 'pc-card');
    var head = el('div', 'pc-head');
    head.appendChild(el('div', 'pc-brand', 'Swift AI Academy'));
    head.appendChild(el('h1', 'pc-title', 'Arena Output Card'));
    head.appendChild(el('div', 'pc-arena', ARENA_LABEL[a]));
    card.appendChild(head);

    var z1 = el('section', 'pc-zone');
    z1.appendChild(el('h2', '', '1. Make one output'));
    z1.appendChild(el('p', 'pc-line', 'Ask the AI for one output, with made-up or non-private details.'));
    z1.appendChild(row('My output', val('oc-out') || '____________________', !!val('oc-out')));
    card.appendChild(z1);

    var z2 = el('section', 'pc-zone');
    z2.appendChild(el('h2', '', '2. Four outputs in your arena'));
    var grid = el('div', 'pc-grid');
    (CARD_DATA[a] || []).forEach(function (c) {
      var box = el('div', 'pc-out');
      box.appendChild(el('h3', '', c.name));
      parts(c.text).forEach(function (p) {
        var li = el('p', 'pc-part');
        if (p.k) { li.appendChild(el('b', '', p.k + ': ')); }
        li.appendChild(document.createTextNode(p.v));
        box.appendChild(li);
      });
      grid.appendChild(box);
    });
    z2.appendChild(grid);
    card.appendChild(z2);

    var z3 = el('section', 'pc-zone');
    z3.appendChild(el('h2', '', '3. Check: source, sums, decision'));
    z3.appendChild(row('Source', val('oc-source') || '____________________', !!val('oc-source')));
    z3.appendChild(row('Comparison (numbers added by hand)', val('oc-nums') || '____________________', !!val('oc-nums')));
    z3.appendChild(row('Correction (what the AI got wrong)', '________________________________', false));
    z3.appendChild(row('Decision', val('oc-decide') || '____________________', !!val('oc-decide')));
    card.appendChild(z3);

    card.appendChild(el('p', 'pc-foot', 'Never type private details into an AI tool. A draft is not official advice or proof of eligibility. A person decides.'));
    sheet.appendChild(card);
  }
  window.__mc2BuildPrint = build;
  if (btn) {
    btn.addEventListener('click', function () {
      build();
      if (msg) { msg.textContent = 'Choose A5 or A4 in the print window. Choose Save as PDF if you have no printer.'; }
      try { window.print(); } catch (e) {}
    });
  }
  window.addEventListener('beforeprint', build);
});

// start screen: the card picture above the title (the overlay is built by the layer)
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var mid = document.querySelector('#saa-start .saa-mid');
    if (!mid || mid.querySelector('.ga5-start-hero')) { return; }
    var img = document.createElement('img');
    img.className = 'ga5-start-hero';
    img.src = 'assets/hero-output-card.svg';
    img.alt = 'A card with three zones: make one output, four outputs in your arena, check source, sums and decision.';
    mid.insertBefore(img, mid.firstChild);
  }, 0);
});

// pictures under the left-hand text
document.addEventListener('DOMContentLoaded', function () {
  function moveFigs() {
    document.querySelectorAll('.ga5-lead-fig').forEach(function (fig) {
      var page = fig.closest('.page');
      var lead = page && page.querySelector('.saa-lead');
      if (lead && fig.parentNode !== lead) { lead.appendChild(fig); }
    });
  }
  moveFigs();
  setTimeout(moveFigs, 60);
  setTimeout(moveFigs, 400);
});
