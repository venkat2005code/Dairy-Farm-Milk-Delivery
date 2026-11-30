/* Kaveri Meadows Dairy — theme, direction, header, menu, filters, plan calculator, forms, subscriber dashboard */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var bodyCls = document.body.classList;
  var isDash = bodyCls.contains('page-dashboard') || bodyCls.contains('page-admin-dashboard');
  var isShell = isDash || bodyCls.contains('page-login') || bodyCls.contains('page-register');
  var NAV_BREAK = isDash ? 1024 : 1280;

  /* Dashboards and sign-in pages use their own shell: drop the marketing header and footer */
  if (isShell) {
    $$('body > .header, body > .footer, body > .to-top, body > .skip-link').forEach(function (el) { el.parentNode.removeChild(el); });
  }

  var money = function (n) { var s = Math.abs(Math.round(n)).toLocaleString('en-IN'); return (n < 0 ? '−₹' : '₹') + s; };
  var litres = function (q) { return q < 1 ? (q * 1000) + ' ml' : (q % 1 ? q.toFixed(1) : q) + ' L'; };

  /* Rates per litre by daily quantity */
  var RATES = { a2: [96, 92, 90], buffalo: [84, 80, 78] };
  var rateFor = function (milk, l) { var r = RATES[milk] || RATES.a2; return l < 1 ? r[0] : l < 2 ? r[1] : r[2]; };
  var bottlesFor = function (l) {
    var big = Math.floor(l), small = l % 1 ? 1 : 0, set = [];
    if (big) set.push((big * 2) + ' × 1 L');
    if (small) set.push('2 × 500 ml');
    return { label: set.join(' + '), count: big * 2 + small * 2 };
  };

  /* Theme and direction */
  $$('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next); store.set('theme', next);
    });
  });
  $$('[data-dir-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var next = root.getAttribute('dir') === 'rtl' ? 'ltr' : 'rtl';
      root.setAttribute('dir', next); store.set('dir', next);
    });
  });

  /* Back to top */
  var toTop = $('[data-to-top]');
  var onScroll = function () { if (toTop) toTop.classList.toggle('is-visible', (window.scrollY || 0) > 700); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* Menu (site drawer or dashboard sidebar) */
  var menuBtn = $('[data-menu-toggle]'), nav = $('[data-nav-list]');
  function setMenu(open) {
    if (!menuBtn || !nav) return;
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn) menuBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!root.classList.contains('menu-open')); });
  if (nav) $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth >= NAV_BREAK) setMenu(false); });
  if (isDash) document.addEventListener('click', function (e) {
    var side = $('.dash__side');
    if (root.classList.contains('menu-open') && side && !side.contains(e.target)) setMenu(false);
  });

  /* Home dropdown */
  $$('[data-dropdown]').forEach(function (dd) {
    var btn = $('[data-dropdown-toggle]', dd);
    function set(open) { dd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!dd.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); setMenu(false); } });
  });

  /* 9 pm cut-off notices */
  function cutoffText() {
    var now = new Date(), close = new Date(now); close.setHours(21, 0, 0, 0);
    var mins = Math.floor((close - now) / 60000);
    if (mins <= 0) return "Tonight's 9 pm cut-off has passed: new orders arrive the morning after tomorrow.";
    var h = Math.floor(mins / 60), m = mins % 60;
    return 'Order in the next ' + (h ? h + ' h ' : '') + m + ' min and it arrives tomorrow morning.';
  }
  var cutoffs = $$('[data-cutoff]');
  if (cutoffs.length) {
    var paintCutoff = function () { cutoffs.forEach(function (el) { el.textContent = cutoffText(); }); };
    paintCutoff(); setInterval(paintCutoff, 30000);
  }

  /* Products: jump bar; the URL hash (products.html#paneer) scrolls to and marks that product */
  var jump = $('[data-jump]');
  if (jump) {
    var jumpLinks = $$('a', jump);
    var markJump = function (id) {
      jumpLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        if (on && a.scrollIntoView && jump.scrollWidth > jump.clientWidth) a.parentNode.scrollLeft = a.offsetLeft - 16;
      });
    };
    var fromHash = function () {
      var id = (location.hash || '').slice(1), el = id && document.getElementById(id);
      if (el && el.hasAttribute('data-cat')) { markJump(id); el.scrollIntoView({ block: 'start' }); }
    };
    window.addEventListener('hashchange', fromHash);
    if (location.hash) setTimeout(fromHash, 0);
    if ('IntersectionObserver' in window) {
      var prodIO = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) markJump(x.target.id); }); }, { rootMargin: '-35% 0px -55% 0px' });
      $$('[data-cat]').forEach(function (el) { prodIO.observe(el); });
    }
  }

  /* Home 1: state of tonight's cut-off on the delivery card */
  $$('[data-cutoff-short]').forEach(function (el) {
    if (new Date().getHours() >= 21) el.textContent = "Tonight's orders closed at 9 pm";
  });

  /* Home 2: household picker */
  var picker = $('[data-picker]');
  if (picker) {
    var MAP = { 2: 0.5, 4: 1.5, 6: 2, 8: 3 };
    var pickOut = $('[data-picker-out]'), pickLink = $('[data-picker-link]');
    var paintPick = function () {
      var p = ($('input[name="people"]:checked', picker) || {}).value || 4, l = MAP[p];
      var month = l * rateFor('a2', l) * 30;
      pickOut.innerHTML = '<strong>' + litres(l) + ' a day</strong> of A2 cow milk, about <strong>' + money(month) + ' a month</strong>';
      if (pickLink) pickLink.href = 'register.html?milk=a2&l=' + l;
    };
    picker.addEventListener('change', paintPick); paintPick();
    picker.addEventListener('submit', function (e) { e.preventDefault(); });
  }

  /* Tabs */
  $$('[data-tabs]').forEach(function (wrap) {
    var tabs = $$('[role="tab"]', wrap);
    var select = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (root.getAttribute('dir') === 'rtl') d = -d;
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });

  /* Plans: litres per day × days = monthly price */
  var calc = $('[data-calc]');
  if (calc) {
    var lit = $('#calc-litres', calc), custom = $('[data-calc-custom]', calc), cdays = $('#calc-days', calc);
    var paintCalc = function () {
      var milk = $('input[name="milk"]:checked', calc).value;
      var l = Math.min(5, Math.max(0.5, Math.round((parseFloat(lit.value) || 1) * 2) / 2));
      var dv = $('input[name="days"]:checked', calc).value;
      custom.hidden = dv !== 'custom';
      var days = dv === 'custom' ? Math.min(31, Math.max(1, parseInt(cdays.value, 10) || 1)) : parseInt(dv, 10);
      var rate = rateFor(milk, l), b = bottlesFor(l);
      $('[data-calc-total]', calc).textContent = money(l * days * rate);
      $('[data-calc-sum]', calc).textContent = litres(l) + ' × ' + days + (days === 1 ? ' day' : ' days') + ' × ₹' + rate + ' a litre';
      $('[data-calc-day]', calc).textContent = money(l * rate);
      $('[data-calc-rate]', calc).textContent = '₹' + rate + ' a litre, ' + (milk === 'a2' ? 'A2 cow' : 'buffalo');
      $('[data-calc-bottles]', calc).textContent = b.label;
      $('[data-calc-deposit]', calc).textContent = money(b.count * 50) + ', refundable';
      $('[data-calc-link]', calc).href = 'register.html?milk=' + milk + '&l=' + l + '&d=' + days;
    };
    $$('[data-step]', calc).forEach(function (b) {
      b.addEventListener('click', function () {
        var v = (parseFloat(lit.value) || 1) + parseFloat(b.dataset.step);
        lit.value = Math.min(5, Math.max(0.5, v)); paintCalc();
      });
    });
    lit.addEventListener('change', function () { lit.value = Math.min(5, Math.max(0.5, Math.round((parseFloat(lit.value) || 1) * 2) / 2)); paintCalc(); });
    calc.addEventListener('input', paintCalc); calc.addEventListener('change', paintCalc);
    paintCalc();
  }

  /* Register: show the plan chosen on the calculator, if any */
  var regQ = new URLSearchParams(location.search), regPlan = null;
  var planNote = $('[data-plan-note]');
  if (planNote && regQ.get('l')) {
    var pl = Math.min(5, Math.max(0.5, parseFloat(regQ.get('l')) || 1)), pm = regQ.get('milk') === 'buffalo' ? 'buffalo' : 'a2';
    var pd = parseInt(regQ.get('d'), 10);
    regPlan = { milk: pm, base: pl };
    planNote.textContent = 'Your plan: ' + litres(pl) + ' ' + (pm === 'a2' ? 'A2 cow milk' : 'buffalo milk') + ' a day' + (pd ? ', ' + pd + ' mornings, ' + money(pl * rateFor(pm, pl) * pd) : '') + '. You can change it later.';
    planNote.hidden = false;
  }

  var toastBox = $('[data-toast]'), toastTimer;
  function showToast(msg) { if (!toastBox) return; toastBox.textContent = msg; toastBox.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastBox.hidden = true; }, 3400); }

  /* Social sign-in buttons open the subscriber dashboard */
  $$('[data-social]').forEach(function (b) {
    b.addEventListener('click', function () { store.set('kmd-session', '1'); location.href = 'dashboard.html'; });
  });

  /* Forms: inline validation that clears as soon as a field is fixed */
  var dateIso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  $$('form[data-form]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    var start = $('#r-start', form);
    if (start) { var d = new Date(); d.setDate(d.getDate() + 2); start.min = dateIso(d); start.value = start.min; }
    var fields = $$('input, select, textarea', form).filter(function (f) { return f.required || f.hasAttribute('data-optional') || f.dataset.match; });
    var check = function (f) {
      var v = (f.value || '').trim(), bad = false;
      if (f.type === 'checkbox') bad = f.required && !f.checked;
      else if (!v) bad = f.required;
      else if (f.type === 'email') bad = !/^\S+@\S+\.\S+$/.test(v);
      else if (f.type === 'tel') bad = v.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').length !== 10;
      else if (f.dataset.kind === 'phone-or-email') bad = !(/^\S+@\S+\.\S+$/.test(v) || v.replace(/\D/g, '').length === 10);
      else if (f.minLength > 0 && v.length < f.minLength) bad = true;
      else if (f.type === 'date' && f.min && v < f.min) bad = true;
      if (!bad && f.dataset.match) bad = v !== document.getElementById(f.dataset.match).value.trim();
      var box = f.closest('.field');
      if (box) box.classList.toggle('has-error', bad);
      f.setAttribute('aria-invalid', String(bad));
      return !bad;
    };
    fields.forEach(function (f) {
      f.addEventListener('blur', function () { if (f.value || f.type === 'checkbox') check(f); });
      var recheck = function () {
        var box = f.closest('.field');
        if (box && box.classList.contains('has-error')) check(f);
        var twin = $('[data-match="' + f.id + '"]', form);
        if (twin && twin.value && twin.closest('.field').classList.contains('has-error')) check(twin);
        var done = $('[data-form-done]', form); if (done) done.hidden = true;
      };
      f.addEventListener('input', recheck); f.addEventListener('change', recheck);
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      fields.forEach(function (f) { if (!check(f) && !first) first = f; });
      if (first) { first.focus(); return; }
      var done = $('[data-form-done]', form);
      if (done) { done.hidden = false; done.focus(); }
      if (form.hasAttribute('data-login')) {
        store.set('kmd-session', '1');
        setTimeout(function () { location.href = 'dashboard.html'; }, 700);
      } else if (form.hasAttribute('data-register')) {
        store.set('kmd-session', '1');
        store.set('kmd-account', JSON.stringify(defaultAccount({ name: $('#r-name').value.trim(), milk: regPlan ? regPlan.milk : 'a2', base: regPlan ? regPlan.base : 1 })));
        setTimeout(function () { location.href = 'dashboard.html'; }, 900);
      } else {
        form.reset();
      }
    });
  });

  /* Reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('is-in'); }); }

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });


  /* Dashboard tables become stacked cards on phones: each cell carries its column name */
  function labelTables() {
    $$('table.table--dash').forEach(function (t) {
      var heads = $$('thead th', t).map(function (th) { return th.textContent.trim(); });
      $$('tbody tr, tfoot tr', t).forEach(function (tr) {
        var i = 0;
        Array.prototype.forEach.call(tr.children, function (cell) {
          if (heads[i]) cell.setAttribute('data-label', heads[i]);
          i += cell.colSpan || 1;
        });
      });
    });
  }

  /* ================= Subscriber dashboard (account data kept in localStorage) ================= */
  function defaultAccount(o) {
    o = o || {};
    return {
      v: 3,
      name: o.name || 'Lakshmi Ramasamy',
      milk: o.milk || 'a2',
      base: o.base || 1,
      skips: ['2026-11-14', '2026-11-15', '2026-12-11', '2026-12-12'],
      pauses: [{ from: '2026-12-24', to: '2026-12-27' }],
      vacation: null,
      qty: { '2026-11-08': (o.base || 1) + 0.5 },
      addons: [
        { id: 1, date: '2026-11-21', item: 'paneer200', n: 1 },
        { id: 2, date: '2026-11-29', item: 'curd500', n: 1 },
        { id: 3, date: '2026-12-05', item: 'curd500', n: 1 },
        { id: 4, date: '2026-12-20', item: 'paneer200', n: 1 }
      ],
      topups: [{ date: '2026-10-27', amt: 3000 }, { date: '2026-11-20', amt: 1000 }],
      note: 'Please hang the bag on the inside of the gate. The dog is friendly.',
      nextId: 10
    };
  }

  if ($('[data-admin]')) adminApp();

  var dash = $('[data-dash]');
  if (!dash) return;

  var TODAY = '2026-11-28', START = '2026-11-01', END = '2026-12-31';
  var ITEMS = {
    curd500: { name: 'Curd 500 g', price: 70 }, curd1k: { name: 'Curd 1 kg', price: 135 },
    paneer200: { name: 'Paneer 200 g', price: 95 }, paneer500: { name: 'Paneer 500 g', price: 230 },
    ghee200: { name: 'A2 ghee 200 ml', price: 340 }, mor500: { name: 'Buttermilk 500 ml', price: 30 }
  };
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var toDate = function (iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
  var add = function (iso, n) { var d = toDate(iso); d.setDate(d.getDate() + n); return dateIso(d); };
  var short = function (iso) { var d = toDate(iso); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
  var dm = function (iso) { var d = toDate(iso); return d.getDate() + ' ' + MON[d.getMonth()]; };
  var longDay = function (iso) { var d = toDate(iso); return DOW_LONG[d.getDay()] + ' ' + d.getDate() + ' ' + MON_LONG[d.getMonth()]; };

  var S;
  try { S = JSON.parse(store.get('kmd-account') || 'null'); } catch (e) { S = null; }
  if (!S || S.v !== 3) S = defaultAccount();
  var save = function () { store.set('kmd-account', JSON.stringify(S)); };
  var rate = function () { return rateFor(S.milk, S.base); };
  var milkName = function () { return S.milk === 'buffalo' ? 'buffalo milk' : 'A2 cow milk'; };

  var closed = function () { return new Date().getHours() >= 21; };
  var firstOpen = function () { return add(TODAY, closed() ? 2 : 1); };

  function status(iso) {
    var away = (S.vacation && iso >= S.vacation.from) ? 'vacation' :
      S.pauses.some(function (p) { return iso >= p.from && iso <= p.to; }) ? 'pause' : null;
    var skip = S.skips.indexOf(iso) > -1;
    var q = S.qty[iso] != null ? S.qty[iso] : S.base;
    var past = iso <= TODAY, open = iso >= firstOpen() && iso <= END;
    var on = !away && !skip;
    var kind = !on ? (away ? 'away' : 'skip') : past ? 'done' : open ? 'plan' : 'locked';
    return { kind: kind, on: on, away: away, skip: skip, q: on ? q : 0, past: past, open: open };
  }
  var addonsOn = function (iso) { return S.addons.filter(function (a) { return a.date === iso; }); };
  var eachDay = function (from, to, fn) { for (var d = from; d <= to; d = add(d, 1)) fn(d); };

  function ledger() {
    var r = rate(), b = S.base, rows = [];
    rows.push({ date: '2026-10-25', text: 'Balance carried from October', amt: 1020 });
    rows.push({ date: '2026-10-25', text: 'November booked: 30 mornings × ' + litres(b) + ' × ₹' + r, amt: -30 * b * r });
    rows.push({ date: '2026-11-25', text: 'December booked: 31 mornings × ' + litres(b) + ' × ₹' + r, amt: -31 * b * r });
    S.topups.forEach(function (t) { rows.push({ date: t.date, text: 'UPI top-up', amt: t.amt }); });
    eachDay(START, END, function (d) {
      var st = status(d);
      if (!st.on) rows.push({ date: d, text: (st.away ? 'Paused ' : 'Skipped ') + short(d) + ', credited', amt: b * r });
      else if (st.q !== b) rows.push({ date: d, text: (st.q > b ? 'Extra ' + litres(st.q - b) : litres(b - st.q) + ' less') + ' on ' + short(d), amt: -(st.q - b) * r });
      if (st.on) addonsOn(d).forEach(function (a) { rows.push({ date: d, text: ITEMS[a.item].name + (a.n > 1 ? ' × ' + a.n : '') + ' for ' + short(d), amt: -ITEMS[a.item].price * a.n }); });
    });
    rows.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
    var bal = 0; rows.forEach(function (row) { bal += row.amt; row.bal = bal; });
    return rows;
  }
  function monthBill(m) {
    var y = '2026-' + String(m + 1).padStart(2, '0'), out = { mornings: 0, litres: 0, addons: 0 };
    eachDay(y + '-01', add(m === 10 ? '2026-12-01' : '2027-01-01', -1), function (d) {
      var st = status(d); if (!st.on) return;
      out.mornings++; out.litres += st.q;
      addonsOn(d).forEach(function (a) { out.addons += ITEMS[a.item].price * a.n; });
    });
    out.amount = out.litres * rate() + out.addons;
    return out;
  }

  var toastEl = $('[data-toast]'), toastT;
  function toast(msg) { if (!toastEl) return; toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 3200); }

  var viewMonth = 10; // November = 10, December = 11
  if (firstOpen() >= '2026-12-01') viewMonth = 11;
  var pending = null;

  function renderCalendar() {
    var cal = $('[data-cal]'), first = new Date(2026, viewMonth, 1, 12), days = new Date(2026, viewMonth + 1, 0).getDate();
    $('[data-cal-month]').textContent = MON_LONG[viewMonth] + ' 2026';
    $('[data-cal-prev]').disabled = viewMonth === 10; $('[data-cal-next]').disabled = viewMonth === 11;
    var html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<span class="cal__dow" role="columnheader">' + d + '</span>'; }).join('');
    var lead = (first.getDay() + 6) % 7;
    for (var i = 0; i < lead; i++) html += '<span class="cal__day cal__day--empty" aria-hidden="true"></span>';
    for (var n = 1; n <= days; n++) {
      var iso = '2026-' + String(viewMonth + 1).padStart(2, '0') + '-' + String(n).padStart(2, '0');
      var st = status(iso), adds = addonsOn(iso).length && st.on;
      var label = st.kind === 'done' ? litres(st.q) : st.kind === 'skip' ? 'Skip' : st.kind === 'away' ? (st.away === 'vacation' ? 'Away' : 'Paused') : litres(st.q);
      var cls = 'cal__day cal__day--' + st.kind + (iso === TODAY ? ' cal__day--today' : '');
      var desc = longDay(iso) + ': ' + (st.kind === 'done' ? litres(st.q) + ' delivered' : st.kind === 'skip' ? 'skipped' : st.kind === 'away' ? 'paused' : litres(st.q) + ' scheduled') + (adds ? ', with add-ons' : '');
      var inner = '<span class="cal__num">' + n + '</span><span class="cal__qty">' + label + '</span>' + (adds ? '<i class="cal__dot"></i>' : '');
      if (st.open) html += '<button type="button" class="' + cls + '" data-day="' + iso + '" aria-label="' + desc + (st.kind === 'skip' ? '. Tap to bring it back' : st.kind === 'plan' ? '. Tap to skip' : '') + '">' + inner + '</button>';
      else html += '<span class="' + cls + '" aria-label="' + desc + (st.kind === 'locked' ? '. Order closed' : '') + '" role="gridcell">' + inner + '</span>';
    }
    cal.innerHTML = html;
  }

  function renderPauses() {
    var list = $('[data-pause-list]'), up = S.pauses.filter(function (p) { return p.to >= TODAY; });
    list.innerHTML = up.length ? up.map(function (p) {
      var i = S.pauses.indexOf(p);
      return '<li><span>Paused ' + (p.from === p.to ? short(p.from) : short(p.from) + ' to ' + short(p.to)) + '</span><button type="button" class="link-btn" data-unpause="' + i + '">Remove</button></li>';
    }).join('') : '';
    var sw = $('[data-vacation]');
    sw.setAttribute('aria-checked', String(!!S.vacation));
    $('[data-vac-note]').textContent = S.vacation ? 'On from ' + longDay(S.vacation.from) + '. Every delivery is held until you switch it off.' : 'Holds every delivery from the next open morning until you switch it off.';
    var min = firstOpen();
    ['#p-from', '#p-to'].forEach(function (id) { var f = $(id); f.min = min; f.max = END; });
  }

  function renderTomorrow() {
    var day = firstOpen(), st = status(day);
    if (pending === null || pending.day !== day) pending = { day: day, q: st.q };
    var isTomorrow = day === add(TODAY, 1);
    $('[data-tm-date]').textContent = longDay(day) + (isTomorrow ? '' : ' (next open morning)');
    $('[data-qty-save]').textContent = isTomorrow ? 'Save for tomorrow' : 'Save for ' + short(day);
    var line = $('[data-cutoff-line]'), chip = $('[data-cutoff-chip]');
    if (closed()) {
      line.textContent = "Tomorrow's order closed at 9 pm. Changes now apply to " + longDay(day) + '.';
      line.classList.add('is-closed'); chip.textContent = 'Closed for tomorrow';
    } else {
      var now = new Date(), close = new Date(now); close.setHours(21, 0, 0, 0);
      var mins = Math.max(0, Math.floor((close - now) / 60000));
      line.textContent = 'Changes close at 9:00 pm tonight, ' + (Math.floor(mins / 60) ? Math.floor(mins / 60) + ' h ' : '') + (mins % 60) + ' min from now.';
      line.classList.remove('is-closed'); chip.textContent = 'Open until 9 pm';
    }
    $('[data-qty-out]').textContent = pending.q ? litres(pending.q) : 'Skip';
    $$('[data-qty-step]').forEach(function (b) { var s = parseFloat(b.dataset.qtyStep); b.disabled = (s < 0 && pending.q <= 0) || (s > 0 && pending.q >= 4); });
    var note = st.away ? 'This morning is inside a pause or vacation.' : 'Your usual: ' + litres(S.base) + ' ' + milkName() + ' at ₹' + rate() + ' a litre';
    if (pending.q !== st.q) note = 'Not saved yet: ' + (pending.q ? litres(pending.q) : 'skip') + ' instead of ' + (st.q ? litres(st.q) : 'skip');
    $('[data-qty-note]').textContent = note;
  }

  function renderAddons() {
    var sel = $('#a-date'), cur = sel.value, opts = '';
    var from = firstOpen();
    for (var i = 0, d = from; i < 21 && d <= END; i++, d = add(d, 1)) opts += '<option value="' + d + '">' + short(d) + (status(d).on ? '' : ' (no delivery)') + '</option>';
    sel.innerHTML = opts; if (cur && $('option[value="' + cur + '"]', sel)) sel.value = cur;
    var it = $('#a-item');
    if (!it.options.length) it.innerHTML = Object.keys(ITEMS).map(function (k) { return '<option value="' + k + '">' + ITEMS[k].name + ', ₹' + ITEMS[k].price + '</option>'; }).join('');
    var up = S.addons.filter(function (a) { return a.date >= from; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    $('[data-addon-list]').innerHTML = up.length ? up.map(function (a) {
      var on = status(a.date).on;
      return '<li><span><strong>' + short(a.date) + '</strong> · ' + ITEMS[a.item].name + (a.n > 1 ? ' × ' + a.n : '') + ' · ' + (on ? money(ITEMS[a.item].price * a.n) : 'on hold, day skipped') + '</span><button type="button" class="link-btn" data-unaddon="' + a.id + '">Remove</button></li>';
    }).join('') : '<li class="is-empty">No add-ons booked for the coming days.</li>';
  }

  function renderMoney() {
    var rows = ledger(), bal = rows.length ? rows[rows.length - 1].bal : 0;
    var w = $('[data-wallet]'); w.textContent = money(bal); w.classList.toggle('is-neg', bal < 0);
    $('[data-wallet-note]').textContent = bal < 0 ? money(-bal) + ' is due for December. Top up, or skip a few days.' : 'Covers everything booked up to 31 December.';
    var tw = $('[data-t-wallet]'); tw.textContent = money(bal); tw.classList.toggle('is-neg', bal < 0);
    $('[data-t-wallet-note]').textContent = bal < 0 ? 'December has ' + money(-bal) + ' due' : 'December is fully paid';
    var nov = monthBill(10), dec = monthBill(11);
    var row = function (name, b, statusHtml) {
      return '<tr><th scope="row">' + name + '</th><td>' + b.mornings + '</td><td>' + (b.litres % 1 ? b.litres.toFixed(1) : b.litres) + ' L</td><td>' + money(b.addons) + '</td><td><strong>' + money(b.amount) + '</strong></td><td>' + statusHtml + '</td></tr>';
    };
    $('[data-bills]').innerHTML =
      row('December 2026', dec, bal < 0 ? '<span class="chip chip--due">Due ' + money(-bal) + '</span> <button type="button" class="link-btn" data-pay="' + (-bal) + '">Pay by UPI</button>' : '<span class="chip chip--ok">Paid from wallet</span>') +
      row('November 2026', nov, '<span class="chip chip--ok">Paid · booked 25 Oct</span>') +
      row('October 2026', { mornings: 29, litres: 29.5, addons: 165, amount: 29.5 * 92 + 165 }, '<span class="chip chip--ok">Paid · booked 25 Sep</span>') +
      row('September 2026', { mornings: 30, litres: 30, addons: 190, amount: 30 * 92 + 190 }, '<span class="chip chip--ok">Paid · booked 25 Aug</span>');
    $('[data-ledger]').innerHTML = rows.slice().reverse().map(function (r) {
      return '<tr><td>' + dm(r.date) + '</td><td>' + r.text + '</td><td class="' + (r.amt >= 0 ? 'amt-plus' : 'amt-minus') + '">' + (r.amt >= 0 ? '+' : '') + money(r.amt) + '</td><td>' + money(r.bal) + '</td></tr>';
    }).join('');

    /* Litres per month chart */
    var hist = [['Jun', 30], ['Jul', 31], ['Aug', 30.5], ['Sep', 30], ['Oct', 29.5], ['Nov', nov.litres]];
    var max = Math.max.apply(null, hist.map(function (h) { return h[1]; })) || 1;
    $('[data-chart]').innerHTML = hist.map(function (h, i) {
      return '<div class="chart__bar' + (i === 5 ? ' is-now' : '') + '"><b>' + (h[1] % 1 ? h[1].toFixed(1) : h[1]) + '</b><i style="height:' + Math.round(h[1] / max * 100) + 'px"></i><span>' + h[0] + '</span></div>';
    }).join('');
  }

  function renderTiles() {
    var tm = add(TODAY, 1), st = status(tm), adds = st.on ? addonsOn(tm) : [];
    $('[data-t-tomorrow]').textContent = st.on ? litres(st.q) : (st.away ? 'Paused' : 'Skipped');
    $('[data-t-tomorrow-note]').textContent = st.on ? milkName().replace(/^./, function (c) { return c.toUpperCase(); }) + (adds.length ? ' + ' + adds.map(function (a) { return ITEMS[a.item].name.toLowerCase(); }).join(', ') : '') + ' · 6:10 to 6:25 am' : 'Credited to your wallet';
    var litresIn = 0, mornings = 0;
    eachDay(START, TODAY, function (d) { var s = status(d); if (s.on) { litresIn += s.q; mornings++; } });
    $('[data-t-litres]').textContent = (litresIn % 1 ? litresIn.toFixed(1) : litresIn) + ' L';
    $('[data-t-litres-note]').textContent = mornings + ' mornings, 1 to 28 November';
    var off = [], d0 = firstOpen();
    eachDay(d0, END, function (d) { if (!status(d).on) off.push(d); });
    if (off.length) {
      var a = off[0], b = a; while (off.indexOf(add(b, 1)) > -1) b = add(b, 1);
      var run = Math.round((toDate(b) - toDate(a)) / 864e5) + 1;
      $('[data-t-break]').textContent = a === b ? short(a) : dm(a) + ' to ' + dm(b);
      $('[data-t-break-note]').textContent = run + (run === 1 ? ' morning' : ' mornings') + ' off · ' + off.length + ' in all before 31 Dec';
    } else {
      $('[data-t-break]').textContent = 'None planned'; $('[data-t-break-note]').textContent = 'Every morning to 31 Dec';
    }
  }

  function renderDeliveries() {
    var out = '';
    for (var i = 0, d = TODAY; i < 8; i++, d = add(d, -1)) {
      var st = status(d), n = toDate(d).getDate(), adds = st.on ? addonsOn(d) : [];
      var time = '6:' + String(10 + (n * 7) % 15).padStart(2, '0') + ' am';
      out += '<li><span class="deliv__date">' + short(d) + '</span><span class="deliv__what">' + (st.on ? '<strong>' + litres(st.q) + ' ' + milkName() + '</strong>' + (adds.length ? ' + ' + adds.map(function (a) { return ITEMS[a.item].name; }).join(', ') : '') + ' · at ' + time + ' · 2 empties collected' : 'No delivery · ' + money(S.base * rate()) + ' credited') + '</span>' +
        '<span class="chip ' + (st.on ? 'chip--ok' : 'chip--plain') + '">' + (st.on ? 'Delivered' : 'Skipped') + '</span></li>';
    }
    $('[data-deliveries]').innerHTML = out;
  }

  function renderAll() {
    var first = S.name.split(' ')[0], h = new Date().getHours();
    $('[data-greeting]').textContent = (h < 12 ? 'Good morning, ' : h < 17 ? 'Good afternoon, ' : 'Good evening, ') + first;
    $('[data-user-name]').textContent = S.name;
    $('[data-user-initials]').textContent = S.name.split(/\s+/).map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase();
    $('[data-bottles]').textContent = bottlesFor(S.base).label;
    var note = $('#d-note'); if (document.activeElement !== note) note.value = S.note || '';
    renderCalendar(); renderPauses(); renderTomorrow(); renderAddons(); renderMoney(); renderTiles(); renderDeliveries();
    labelTables();
  }
  function commit(msg) { save(); pending = null; renderAll(); if (msg) toast(msg); }

  /* Calendar: tap a day to skip or restore it */
  $('[data-cal]').addEventListener('click', function (e) {
    var cell = e.target.closest('[data-day]'); if (!cell) return;
    var d = cell.dataset.day, st = status(d), amt = money(S.base * rate());
    if (st.away) { toast('This day is inside a pause or vacation. Change that below.'); return; }
    if (st.skip) { S.skips.splice(S.skips.indexOf(d), 1); commit(short(d) + ' is back on. ' + amt + ' taken from the wallet.'); }
    else { S.skips.push(d); commit('Skipped ' + short(d) + '. ' + amt + ' back in your wallet.'); }
  });
  $('[data-cal-prev]').addEventListener('click', function () { viewMonth = 10; renderCalendar(); });
  $('[data-cal-next]').addEventListener('click', function () { viewMonth = 11; renderCalendar(); });

  /* Pause a date range */
  var pf = $('[data-pause-form]');
  var pCheck = function (f) {
    var v = f.value, bad = !v || v < f.min || v > END;
    if (!bad && f.id === 'p-to') bad = v < $('#p-from').value;
    f.closest('.field').classList.toggle('has-error', bad); f.setAttribute('aria-invalid', String(bad)); return !bad;
  };
  $$('input', pf).forEach(function (f) {
    var re = function () { if (f.closest('.field').classList.contains('has-error')) pCheck(f); if (f.id === 'p-from' && $('#p-to').value) { var t = $('#p-to'); if (t.closest('.field').classList.contains('has-error')) pCheck(t); } };
    f.addEventListener('input', re); f.addEventListener('change', re);
  });
  pf.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = pCheck($('#p-from')), b = pCheck($('#p-to'));
    if (!a || !b) return;
    var from = $('#p-from').value, to = $('#p-to').value;
    S.pauses.push({ from: from, to: to });
    S.skips = S.skips.filter(function (d) { return d < from || d > to; });
    pf.reset(); commit('Paused ' + short(from) + ' to ' + short(to) + '. The wallet has been credited.');
  });
  pf.addEventListener('click', function (e) {
    var b = e.target.closest('[data-unpause]'); if (!b) return;
    var i = +b.dataset.unpause, p = S.pauses[i], from = firstOpen();
    /* a pause already under way keeps its past days; a future one is removed */
    if (p.from < from) S.pauses.splice(i, 1, { from: p.from, to: add(from, -1) });
    else S.pauses.splice(i, 1);
    commit('Pause removed. Deliveries are back on for those days.');
  });

  /* Vacation mode */
  $('[data-vacation]').addEventListener('click', function () {
    if (S.vacation) { S.vacation = null; commit('Vacation mode is off. Deliveries restart from ' + short(firstOpen()) + '.'); }
    else { S.vacation = { from: firstOpen() }; commit('Vacation mode is on from ' + short(firstOpen()) + '. Every booked morning is credited back.'); }
  });

  /* Tomorrow's quantity */
  $$('[data-qty-step]').forEach(function (b) {
    b.addEventListener('click', function () { pending.q = Math.min(4, Math.max(0, pending.q + parseFloat(b.dataset.qtyStep))); renderTomorrow(); });
  });
  $('[data-qty-save]').addEventListener('click', function () {
    var d = pending.day, st = status(d);
    if (st.away) { toast('This morning is inside a pause or vacation. Change that first.'); return; }
    if (pending.q === 0) { if (!st.skip) S.skips.push(d); delete S.qty[d]; commit('Skipped ' + short(d) + '. ' + money(S.base * rate()) + ' back in your wallet.'); return; }
    if (st.skip) S.skips.splice(S.skips.indexOf(d), 1);
    if (pending.q === S.base) delete S.qty[d]; else S.qty[d] = pending.q;
    commit('Saved: ' + litres(pending.q) + ' on ' + short(d) + '.');
  });

  /* Add-ons */
  var af = $('[data-addon-form]');
  var aCheck = function () { var f = $('#a-date'), bad = !f.value || !status(f.value).on; f.closest('.field').classList.toggle('has-error', bad); f.setAttribute('aria-invalid', String(bad)); return !bad; };
  $('#a-date').addEventListener('change', function () { if ($('#a-date').closest('.field').classList.contains('has-error')) aCheck(); });
  $('#a-date').addEventListener('input', function () { if ($('#a-date').closest('.field').classList.contains('has-error')) aCheck(); });
  af.addEventListener('submit', function (e) {
    e.preventDefault(); if (!aCheck()) return;
    var a = { id: S.nextId++, date: $('#a-date').value, item: $('#a-item').value, n: parseInt($('#a-qty').value, 10) || 1 };
    S.addons.push(a);
    commit(ITEMS[a.item].name + (a.n > 1 ? ' × ' + a.n : '') + ' added for ' + short(a.date) + ', ' + money(ITEMS[a.item].price * a.n) + '.');
  });
  $('[data-addon-list]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-unaddon]'); if (!b) return;
    S.addons = S.addons.filter(function (a) { return String(a.id) !== b.dataset.unaddon; });
    commit('Add-on removed and refunded to the wallet.');
  });

  /* Wallet */
  $$('[data-topup]').forEach(function (b) {
    b.addEventListener('click', function () { var amt = +b.dataset.topup; S.topups.push({ date: TODAY, amt: amt }); commit(money(amt) + ' added by UPI.'); });
  });
  $('[data-bills]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pay]'); if (!b) return;
    var amt = Math.ceil(+b.dataset.pay); S.topups.push({ date: TODAY, amt: amt }); commit('December paid: ' + money(amt) + ' by UPI.');
  });

  /* Rider note */
  $('[data-note-form]').addEventListener('submit', function (e) {
    e.preventDefault(); S.note = $('#d-note').value.trim(); save();
    var s = $('[data-note-saved]'); s.hidden = false; setTimeout(function () { s.hidden = true; }, 3000);
  });
  $('#d-note').addEventListener('input', function () { $('[data-note-saved]').hidden = true; });

  /* Session */
  $('[data-logout]').addEventListener('click', function () { store.del('kmd-session'); });
  $('[data-reset]').addEventListener('click', function () { S = defaultAccount(); save(); pending = null; renderAll(); toast('Your account is back to where it started.'); });
  $('[data-today]').textContent = longDay(TODAY) + ' 2026';

  /* Sidebar: highlight the section in view */
  var links = $$('[data-dash-link]');
  var setActive = function (id) { links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + id); }); };
  setActive('overview');
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    links.forEach(function (a) { var s = document.getElementById(a.getAttribute('href').slice(1)); if (s) secIO.observe(s); });
  }

  renderAll();
  setInterval(renderTomorrow, 30000);

  /* ================= Dairy admin dashboard (data kept in localStorage) ================= */
  function adminApp() {
    var ITEM_PRICE = { curd: 70, paneer: 95, ghee: 340 };
    var ROUTES = [
      { id: 1, name: 'Perundurai Road, Kumalankuttai', rider: 'Senthil', homes: 131, a2: 88, buf: 25, curd: 7, paneer: 5, ghee: 1, off: 5 },
      { id: 2, name: 'Thindal, Vidya Nagar', rider: 'Murugesan', homes: 126, a2: 92, buf: 18, curd: 6, paneer: 8, ghee: 0, off: 4 },
      { id: 3, name: 'Veerappanchatram, Chithode Road', rider: 'Prakash', homes: 118, a2: 66, buf: 34, curd: 11, paneer: 3, ghee: 1, off: 6 },
      { id: 4, name: 'Brough Road, Fort, Periyar Nagar', rider: 'Selvaraj', homes: 135, a2: 90, buf: 26, curd: 5, paneer: 7, ghee: 2, off: 5 },
      { id: 5, name: 'Sampath Nagar, Nasiyanur Road', rider: 'Ganesan', homes: 115, a2: 72, buf: 23, curd: 4, paneer: 4, ghee: 0, off: 4 },
      { id: 6, name: 'Surampatti, Kollampalayam', rider: 'Ramesh', homes: 0, a2: 0, buf: 0, curd: 0, paneer: 0, ghee: 0, off: 0, starts: '1 Dec' }
    ];
    var OTHER_DUE = { homes: 27, amt: 18640 };
    function defaults() {
      return {
        v: 1,
        loaded: {},
        subs: [
          { id: 'KMD-2148', name: 'Lakshmi Ramasamy', phone: '98430 21480', route: 2, area: 'Thindal', milk: 'a2', l: 1, st: 'active', wallet: -232, add: 'curd' },
          { id: 'KMD-1032', name: 'Revathi Sundaram', phone: '94431 60218', route: 2, area: 'Thindal', milk: 'a2', l: 1.5, st: 'active', wallet: 1240, add: 'paneer' },
          { id: 'KMD-1854', name: 'Priya Karthikeyan', phone: '99524 70316', route: 2, area: 'Vidya Nagar', milk: 'a2', l: 0.5, st: 'active', wallet: 48 },
          { id: 'KMD-1590', name: 'Fathima Begum', phone: '97877 41205', route: 2, area: 'Vidya Nagar', milk: 'a2', l: 1, st: 'active', wallet: 86 },
          { id: 'KMD-0877', name: 'Divya Arun', phone: '90031 55872', route: 1, area: 'Perundurai Road', milk: 'a2', l: 0.5, st: 'active', wallet: 410 },
          { id: 'KMD-0633', name: 'R. Balasubramanian', phone: '94860 12944', route: 1, area: 'Kumalankuttai', milk: 'a2', l: 1, st: 'active', wallet: 95 },
          { id: 'KMD-1123', name: 'Joseph Arokiasamy', phone: '98945 30771', route: 1, area: 'Perundurai Road', milk: 'a2', l: 1.5, st: 'active', wallet: 205 },
          { id: 'KMD-0412', name: 'S. Kandasamy', phone: '94433 08159', route: 3, area: 'Veerappanchatram', milk: 'buffalo', l: 2, st: 'active', wallet: 1905 },
          { id: 'KMD-0350', name: 'Selvi Murugan', phone: '96295 44810', route: 3, area: 'Chithode Road', milk: 'buffalo', l: 1, st: 'active', wallet: 770 },
          { id: 'KMD-0788', name: 'Kavitha Senthil', phone: '98421 67390', route: 3, area: 'Veerappanchatram', milk: 'a2', l: 1, st: 'active', wallet: -96 },
          { id: 'KMD-0219', name: 'Meenakshi Raman', phone: '94424 11873', route: 4, area: 'Brough Road', milk: 'a2', l: 1, st: 'vacation', wallet: 2760 },
          { id: 'KMD-1288', name: 'Anitha Gopal', phone: '99657 20184', route: 4, area: 'Periyar Nagar', milk: 'a2', l: 1.5, st: 'active', wallet: 312, add: 'ghee' },
          { id: 'KMD-0954', name: 'Mohammed Irfan', phone: '97505 88213', route: 4, area: 'Fort', milk: 'buffalo', l: 1.5, st: 'paused', wallet: 640 },
          { id: 'KMD-1777', name: 'Prakash Venkatesan', phone: '90254 37761', route: 5, area: 'Sampath Nagar', milk: 'buffalo', l: 1, st: 'active', wallet: -480 },
          { id: 'KMD-1406', name: 'Geetha Subramaniam', phone: '98652 19047', route: 5, area: 'Nasiyanur Road', milk: 'a2', l: 2, st: 'active', wallet: -1120 },
          { id: 'KMD-1921', name: 'Harish Chandran', phone: '93603 52418', route: 6, area: 'Kollampalayam', milk: 'a2', l: 1, st: 'new', wallet: 2852 }
        ],
        reqs: [
          { id: 'REQ-311', sub: 'KMD-1777', kind: 'Skip', text: 'Sun 29 Nov only. Family wedding in Salem.', tomorrow: true, st: 'pending', at: '8:42 pm' },
          { id: 'REQ-312', sub: 'KMD-0350', kind: 'Vacation', text: 'From Sun 29 Nov until further notice. Visiting her son in Coimbatore.', tomorrow: true, st: 'pending', at: '8:55 pm' },
          { id: 'REQ-309', sub: 'KMD-0788', kind: 'Pause', text: 'Wed 2 Dec to Wed 9 Dec. Pilgrimage to Palani.', tomorrow: false, st: 'pending', at: '7:10 pm' },
          { id: 'REQ-305', sub: 'KMD-0954', kind: 'Pause', text: 'Sun 29 Nov to Tue 1 Dec. House painting.', tomorrow: true, st: 'approved', at: '11:20 am' }
        ],
        paid: {}
      };
    }
    var A;
    try { A = JSON.parse(store.get('kmd-admin') || 'null'); } catch (e) { A = null; }
    if (!A || A.v !== 1) A = defaults();
    var saveA = function () { store.set('kmd-admin', JSON.stringify(A)); };
    var subById = function (id) { return A.subs.filter(function (x) { return x.id === id; })[0]; };
    var lt = function (n) { return (n % 1 ? n.toFixed(1) : n) + ' L'; };
    var num = function (n) { return Math.round(n).toLocaleString('en-IN'); };
    var balance = function (x) { return x.wallet + (A.paid[x.id] || 0); };

    function sheet() {
      return ROUTES.map(function (r) {
        var row = { r: r, homes: r.homes, a2: r.a2, buf: r.buf, curd: r.curd, paneer: r.paneer, ghee: r.ghee, off: r.off };
        A.subs.forEach(function (x) {
          if (x.route !== r.id || x.st === 'new') return;
          row.homes++;
          if (x.st !== 'active') { row.off++; return; }
          row[x.milk === 'a2' ? 'a2' : 'buf'] += x.l;
          if (x.add) row[x.add]++;
        });
        row.homes -= row.off;
        return row;
      });
    }

    function renderSheet() {
      var rows = sheet(), t = { homes: 0, a2: 0, buf: 0, curd: 0, paneer: 0, ghee: 0, off: 0 };
      var live = rows.filter(function (x) { return !x.r.starts; });
      $('[data-sheet]').innerHTML = rows.map(function (x) {
        if (x.r.starts) return '<tr class="is-off"><th scope="row">Route ' + x.r.id + ' · ' + x.r.name + '</th><td>' + x.r.rider + '</td><td colspan="6">Starts ' + x.r.starts + ', 22 homes booked</td><td><span class="chip chip--plain">Not running</span></td></tr>';
        ['homes', 'a2', 'buf', 'curd', 'paneer', 'ghee', 'off'].forEach(function (k) { t[k] += x[k]; });
        var on = !!A.loaded[x.r.id];
        return '<tr><th scope="row">Route ' + x.r.id + ' · ' + x.r.name + '</th><td>' + x.r.rider + '</td><td>' + x.homes + '</td><td>' + lt(x.a2) + '</td><td>' + lt(x.buf) + '</td><td>' + x.curd + '</td><td>' + x.paneer + '</td><td>' + x.ghee + '</td>' +
          '<td><button type="button" class="load-btn" data-load="' + x.r.id + '" aria-pressed="' + on + '">' + (on ? 'Loaded' : 'Mark loaded') + '</button></td></tr>';
      }).join('');
      $('[data-sheet-total]').innerHTML = '<tr><th scope="row">All routes</th><td>9 riders</td><td>' + t.homes + '</td><td>' + lt(t.a2) + '</td><td>' + lt(t.buf) + '</td><td>' + t.curd + '</td><td>' + t.paneer + '</td><td>' + t.ghee + '</td><td></td></tr>';
      var n = live.filter(function (x) { return A.loaded[x.r.id]; }).length;
      var chip = $('[data-sheet-chip]'); chip.textContent = 'Loaded: ' + n + ' of ' + live.length + ' routes';
      chip.className = 'chip ' + (n === live.length ? 'chip--ok' : 'chip--plain');
      return t;
    }

    function renderTiles(t) {
      var active = A.subs.filter(function (x) { return x.st !== 'new'; }).length + ROUTES.reduce(function (a, r) { return a + r.homes; }, 0);
      $('[data-a-subs]').textContent = num(active);
      $('[data-a-subs-note]').textContent = 'on five routes · route 6 starts 1 Dec';
      $('[data-a-litres]').textContent = lt(t.a2 + t.buf);
      $('[data-a-litres-note]').textContent = lt(t.a2) + ' A2 cow · ' + lt(t.buf) + ' buffalo';
      $('[data-a-pauses]').textContent = t.off;
      $('[data-a-pauses-note]').textContent = t.off + ' homes skipped, paused or away';
      var dueSubs = A.subs.filter(function (x) { return balance(x) < 0; });
      var due = OTHER_DUE.amt + dueSubs.reduce(function (a, x) { return a - balance(x); }, 0);
      $('[data-a-due]').textContent = money(due);
      $('[data-a-due-note]').textContent = (OTHER_DUE.homes + dueSubs.length) + ' wallets below zero for December';
    }

    var filt = { q: '', route: 'all' };
    function statusChip(x) {
      return x.st === 'active' ? '<span class="chip chip--ok">Delivering</span>' :
        x.st === 'new' ? '<span class="chip chip--plain">Starts 1 Dec</span>' :
        x.st === 'vacation' ? '<span class="chip">Vacation</span>' : '<span class="chip chip--due">Paused</span>';
    }
    function renderSubs() {
      var q = filt.q.toLowerCase();
      var list = A.subs.filter(function (x) {
        return (filt.route === 'all' || String(x.route) === filt.route) &&
          (!q || (x.name + ' ' + x.id + ' ' + x.area + ' ' + x.phone.replace(/\s/g, '')).toLowerCase().indexOf(q.replace(/\s/g, '')) > -1 || (x.name + ' ' + x.area).toLowerCase().indexOf(q) > -1);
      });
      $('[data-subs]').innerHTML = list.map(function (x) {
        var b = balance(x);
        var act = x.st === 'new' ? '<span class="chip chip--plain">Not started</span>' :
          '<button type="button" class="act-btn" data-hold="' + x.id + '">' + (x.st === 'active' ? 'Hold tomorrow' : 'Resume') + '</button>';
        return '<tr><td>' + x.id + '</td><td><strong>' + x.name + '</strong></td><td>R' + x.route + ' · ' + x.area + '</td><td>' + lt(x.l) + ' ' + (x.milk === 'a2' ? 'A2 cow' : 'buffalo') + (x.add ? ' + ' + x.add : '') + '</td><td>' + statusChip(x) + '</td><td class="' + (b < 0 ? 'amt-due' : '') + '">' + money(b) + '</td><td>' + act + '</td></tr>';
      }).join('');
      $('[data-sub-empty]').hidden = list.length > 0;
      $('[data-sub-count]').textContent = 'Showing ' + list.length + ' of ' + A.subs.length + ' accounts with activity this week (640 homes in all)';
    }

    function renderReqs() {
      $('[data-requests]').innerHTML = A.reqs.map(function (r) {
        var x = subById(r.sub);
        var right = r.st === 'pending' ?
          '<div class="req__acts"><button type="button" class="act-btn" data-req="' + r.id + '" data-do="approve">Approve</button><button type="button" class="link-btn" data-req="' + r.id + '" data-do="decline">Decline</button></div>' :
          '<span class="chip ' + (r.st === 'approved' ? 'chip--ok' : 'chip--plain') + '">' + (r.st === 'approved' ? 'Approved' : 'Declined') + '</span>';
        return '<li><div><strong>' + r.kind + ' · ' + x.name + '</strong><span>' + r.text + '</span><span>' + r.id + ' · R' + x.route + ' ' + x.area + ' · sent ' + r.at + '</span></div>' + right + '</li>';
      }).join('');
    }

    function renderWeek() {
      var days = ['Sun 22', 'Mon 23', 'Tue 24', 'Wed 25', 'Thu 26', 'Fri 27', 'Sat 28'];
      var coll = [612, 608, 619, 615, 604, 617, 621], del = [548, 551, 556, 549, 543, 553, 558];
      var lo = 0, hi = 640;
      var h = function (v) { return Math.round((v - lo) / (hi - lo) * 100) + '%'; };
      $('[data-week]').innerHTML = days.map(function (d, i) {
        return '<div class="wk__day"><div class="wk__bars"><i class="c" style="height:' + h(coll[i]) + '" title="' + coll[i] + ' L collected"></i><i class="d" style="height:' + h(del[i]) + '" title="' + del[i] + ' L delivered"></i></div><span>' + d + '</span></div>';
      }).join('');
      var c = coll.reduce(function (a, b) { return a + b; }, 0), dl = del.reduce(function (a, b) { return a + b; }, 0);
      $('[data-week-sum]').innerHTML = '<div><dt>Collected</dt><dd>' + num(c) + ' L</dd></div><div><dt>Delivered as milk</dt><dd>' + num(dl) + ' L</dd></div><div><dt>To curd, paneer, ghee</dt><dd>' + num(c - dl) + ' L</dd></div>';
    }

    var billFilter = 'all';
    function renderBills() {
      var rows = A.subs.filter(function (x) {
        var b = balance(x); return billFilter === 'all' || (billFilter === 'due' ? b < 0 : b >= 0);
      });
      $('[data-bills-admin]').innerHTML = rows.map(function (x) {
        var b = balance(x), booked = x.st === 'new' ? 31 * x.l * rateFor(x.milk, x.l) : 31 * x.l * rateFor(x.milk, x.l);
        return '<tr><td>' + x.id + '</td><td><strong>' + x.name + '</strong></td><td>' + money(booked) + '</td><td class="' + (b < 0 ? 'amt-due' : '') + '">' + money(b) + '</td><td>' +
          (b < 0 ? '<span class="chip chip--due">Due ' + money(-b) + '</span>' : '<span class="chip chip--ok">' + (A.paid[x.id] ? 'Paid by UPI' : 'Paid from wallet') + '</span>') + '</td><td>' +
          (b < 0 ? '<button type="button" class="act-btn" data-paid="' + x.id + '">Mark paid</button>' : '<span class="chip chip--plain">Settled</span>') + '</td></tr>';
      }).join('') || '<tr><td colspan="6">No bills in this view.</td></tr>';
      $$('[data-bill-filter]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.billFilter === billFilter)); });
    }

    function renderAdmin() { var t = renderSheet(); renderTiles(t); renderSubs(); renderReqs(); renderBills(); labelTables(); }
    function commitA(msg) { saveA(); renderAdmin(); if (msg) showToast(msg); }

    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-load]');
      if (b) { var id = b.dataset.load; A.loaded[id] = !A.loaded[id]; commitA('Route ' + id + (A.loaded[id] ? ' marked loaded.' : ' set back to not loaded.')); return; }
      b = e.target.closest('[data-hold]');
      if (b) {
        var x = subById(b.dataset.hold);
        x.st = x.st === 'active' ? 'paused' : 'active';
        commitA(x.name + (x.st === 'active' ? ' is back on tomorrow’s sheet.' : ' is held for tomorrow. ' + money(x.l * rateFor(x.milk, x.l)) + ' credited.'));
        if (x.st === 'paused') x.wallet += x.l * rateFor(x.milk, x.l); else x.wallet -= x.l * rateFor(x.milk, x.l);
        saveA(); renderAdmin(); return;
      }
      b = e.target.closest('[data-req]');
      if (b) {
        var r = A.reqs.filter(function (q) { return q.id === b.dataset.req; })[0], s = subById(r.sub);
        r.st = b.dataset.do === 'approve' ? 'approved' : 'declined';
        if (r.st === 'approved' && r.tomorrow && s.st === 'active') { s.st = r.kind === 'Vacation' ? 'vacation' : 'paused'; s.wallet += s.l * rateFor(s.milk, s.l); }
        commitA(r.kind + ' for ' + s.name + (r.st === 'approved' ? ' approved' + (r.tomorrow ? ' and removed from tomorrow’s sheet.' : '.') : ' declined. The desk will call them.'));
        return;
      }
      b = e.target.closest('[data-paid]');
      if (b) { var p = subById(b.dataset.paid); var owe = -balance(p); A.paid[p.id] = (A.paid[p.id] || 0) + owe; commitA(p.name + ': ' + money(owe) + ' marked paid.'); return; }
      b = e.target.closest('[data-bill-filter]');
      if (b) { billFilter = b.dataset.billFilter; renderBills(); labelTables(); }
    });
    var search = $('[data-sub-search]'), routeSel = $('[data-sub-route]');
    search.addEventListener('input', function () { filt.q = search.value.trim(); renderSubs(); labelTables(); });
    routeSel.addEventListener('change', function () { filt.route = routeSel.value; renderSubs(); labelTables(); });
    $('[data-admin-reset]').addEventListener('click', function () { A = defaults(); saveA(); renderAdmin(); showToast('Dashboard is back to where it started.'); });

    var links = $$('[data-dash-link]');
    var setActive = function (id) { links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + id); }); };
    setActive('overview');
    if ('IntersectionObserver' in window) {
      var io2 = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) setActive(x.target.id); }); }, { rootMargin: '-30% 0px -60% 0px' });
      links.forEach(function (a) { var s = document.getElementById(a.getAttribute('href').slice(1)); if (s) io2.observe(s); });
    }
    renderWeek(); renderAdmin();
  }
})();

/* Home banner fills the first screen, so no strip of the next section shows under it */
(function () {
  if (!/(^|\/)(index|home2)\.html$|\/$/.test(location.pathname)) return;
  var main = document.querySelector('main'); if (!main) return;
  var hero = Array.prototype.filter.call(main.children, function (e) { return e.offsetHeight > 200; })[0];
  if (!hero) return;
  hero.classList.add('hero-fill');
  var kids = Array.prototype.filter.call(hero.children, function (e) {
    var p = getComputedStyle(e).position; return p !== 'absolute' && p !== 'fixed';
  });
  function fit() {
    hero.style.minHeight = hero.style.paddingTop = '';
    if (kids[0]) kids[0].style.minHeight = '';
    if (window.innerWidth < 900) return;
    var box = hero.getBoundingClientRect();
    var want = Math.min(window.innerHeight - (box.top + window.scrollY), 1100);
    if (want <= hero.offsetHeight) return;
    hero.style.minHeight = want + 'px';
    var cs = getComputedStyle(hero);
    if (cs.display !== 'block' || !kids.length) return;
    /* A plain block banner keeps its content at the top, so share the spare room out */
    box = hero.getBoundingClientRect();
    var last = kids[kids.length - 1].getBoundingClientRect();
    var spare = box.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth) - last.bottom;
    if (spare < 2) return;
    var bleed = Array.prototype.some.call(hero.querySelectorAll('img, video'), function (m) {
      var r = m.getBoundingClientRect(); return r.height > 200 && r.top - box.top < 2;
    });
    if (bleed) kids[0].style.minHeight = Math.floor(kids[0].getBoundingClientRect().height + spare) + 'px';   /* picture runs edge to edge: stretch it */
    else hero.style.paddingTop = (parseFloat(cs.paddingTop) + spare / 2) + 'px';  /* otherwise centre the content */
  }
  fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();

/* Hero background video: only on larger screens, no reduced motion, no data saver */
(function () {
  var v = document.querySelector("[data-hero-video]");
  if (!v) return;
  var c = navigator.connection || {};
  if (window.matchMedia("(max-width: 767px), (prefers-reduced-motion: reduce)").matches || c.saveData || /2g/.test(c.effectiveType || "")) return;
  var s = v.querySelector("source[data-src]"); s.src = s.getAttribute("data-src");
  v.load();
  v.addEventListener("playing", function () { v.classList.add("is-playing"); }, { once: true });
  var p = v.play(); if (p && p.catch) p.catch(function () {});
})();
