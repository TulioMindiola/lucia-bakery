/* Lucia Bakery — page behaviour: hero crossfade, «Tu caja» → WhatsApp, chips, sedes, motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 767px)');
  var WA = '573208526331';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var money = function (v) { return '$' + v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };

  /* ---------- nav hides on the way down, returns on the way up ---------- */
  var nav = $('#nav'), lastY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (y > 400 && y > lastY + 6) nav.classList.add('is-hidden');
    else if (y < lastY - 6 || y < 400) nav.classList.remove('is-hidden');
    lastY = y;
  }, { passive: true });
  nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });

  /* ---------- hero: the stack changes flavour (slow crossfade) ---------- */
  var FLAVORS = [
    ['Caramelo salado', 'Centro de caramelo y trozos de macadamia'],
    ['Pistacho', 'Crema de pistacho, chocolate blanco y pistachos'],
    ['Raffaello', 'Chocolate blanco, fudge y lluvia de coco']
  ];
  var stacks = $$('.hero__stack'), facts = $('.hero__facts'), hi = 0, heroTimer = null;
  function heroNext() {
    if (document.hidden) return;
    var next = (hi + 1) % stacks.length;
    stacks[next].loading = 'eager';
    stacks[hi].classList.remove('is-on');
    stacks[next].classList.add('is-on');
    facts.classList.add('is-out');
    setTimeout(function () {
      $('[data-hero-name]').textContent = FLAVORS[next][0];
      $('[data-hero-desc]').textContent = FLAVORS[next][1];
      facts.classList.remove('is-out');
    }, 600);
    hi = next;
  }
  if (!reduce && stacks.length > 1) {
    stacks.forEach(function (s) { s.loading = 'eager'; });
    heroTimer = setInterval(heroNext, 6200);
  }

  /* ---------- Tu caja: the order lives here ---------- */
  var rows = $$('.row');
  var byId = {};
  rows.forEach(function (r) { byId[r.dataset.id] = r; });
  var order = {};           // id -> qty
  var picks = [];           // ids in the order they were added (for the dots)
  var sumEl = $('[data-sum]'), dotsEl = $('[data-dots]'), sendEl = $('[data-send]'), entrega = $('[data-entrega]');
  var countEls = $$('[data-count]');

  function setQty(id, q, from) {
    var row = byId[id];
    if (!row) return;
    q = Math.max(0, Math.min(24, q));
    var prev = order[id] || 0;
    order[id] = q;
    if (q > prev) for (var i = prev; i < q; i++) picks.push(id);
    if (q < prev) for (var j = prev; j > q; j--) picks.splice(picks.lastIndexOf(id), 1);
    $('[data-n]', row).textContent = q;
    $('[data-minus]', row).disabled = q === 0;
    render(q > prev ? id : null, from);
  }

  function render(addedId, from) {
    var items = 0, total = 0, lines = [];
    rows.forEach(function (r) {
      var q = order[r.dataset.id] || 0;
      if (!q) return;
      var isBites = r.dataset.id === 'brownie';
      items += isBites ? 0 : q;
      total += q * +r.dataset.price;
      lines.push('• ' + q + ' ' + r.dataset.name);
    });
    var bites = order.brownie || 0;
    var parts = [];
    if (items) parts.push(items + (items === 1 ? ' galleta' : ' galletas'));
    if (bites) parts.push(bites + (bites === 1 ? ' vaso de bites' : ' vasos de bites'));
    sumEl.textContent = parts.length ? parts.join(' + ') + ' · ' + money(total) : 'Toca + en los sabores que quieras.';
    var n = items + bites;
    countEls.forEach(function (c) { c.textContent = n; c.hidden = n === 0; });

    // the box fills with round photos of what you picked, on their paper
    dotsEl.innerHTML = '';
    picks.slice(-18).forEach(function (id, k, arr) {
      var li = document.createElement('li');
      var im = document.createElement('img');
      im.src = 'assets/img/dot-' + id + '.webp'; im.alt = ''; im.width = 56; im.height = 56;
      li.appendChild(im);
      dotsEl.appendChild(li);
      if (addedId && k === arr.length - 1 && !reduce && window.gsap) {
        gsap.from(li, { scale: .2, y: -30, rotation: -40, duration: .55, ease: 'back.out(2)' });
      }
    });

    var msg = 'Hola Lucia Bakery 🍪 Quiero hacer un pedido:\n' + (lines.length ? lines.join('\n') : '(todavía no elijo sabores)') + // taste-skill-ignore: emoji only inside the WhatsApp message text
      (total ? '\nTotal aprox.: ' + money(total) : '') + '\nEntrega: ' + entrega.value +
      (/^Domicilio/.test(entrega.value) ? '\n¿Me confirman disponibilidad y valor del domicilio?' : '\n¿Me confirman que está listo para recoger?');
    sendEl.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }
  entrega.addEventListener('change', function () { render(); });

  rows.forEach(function (r) {
    $('[data-plus]', r).addEventListener('click', function () { setQty(r.dataset.id, (order[r.dataset.id] || 0) + 1, this); activate(r); });
    $('[data-minus]', r).addEventListener('click', function () { setQty(r.dataset.id, (order[r.dataset.id] || 0) - 1, this); });
  });
  $$('[data-add]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.add;
      setQty(id, (order[id] || 0) + 1, b);
      b.textContent = 'En tu caja: ' + order[id];
      clearTimeout(b._t);
      b._t = setTimeout(function () { b.textContent = 'Agregar otra'; }, 1600);
    });
  });
  // the nav action scrolls to the box once something is in it, otherwise it opens WhatsApp
  $$('[data-wa-generic]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var n = Object.keys(order).reduce(function (s, k) { return s + order[k]; }, 0);
      if (!n) { e.preventDefault(); window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent('Hola Lucia Bakery, quiero hacer un pedido 🍪'), '_blank', 'noopener'); } // taste-skill-ignore: emoji only inside the WhatsApp message text
    });
  });
  render();

  /* on a phone the box follows the list, outside the stretch where the photo band sticks */
  var boxEl = $('.box'), sideEl = $('.menu__side'), menuEl = $('#sabores');
  function placeBox() {
    if (phone.matches) { if (boxEl.parentNode !== menuEl.parentNode) { boxEl.classList.add('box--solo'); menuEl.after(boxEl); } }
    else if (boxEl.parentNode !== sideEl) { boxEl.classList.remove('box--solo'); sideEl.appendChild(boxEl); }
  }
  placeBox();
  if (phone.addEventListener) phone.addEventListener('change', placeBox);

  /* ---------- the list: active row, photo crossfade, description ---------- */
  var photo = $('.menu__photo'), active = rows[0];
  var imgs = {};
  imgs[rows[0].dataset.id] = $('.menu__img', photo);
  function activate(r) {
    if (!r || r === active) return;
    if (active) { active.classList.remove('is-active'); $('.row__name', active).setAttribute('aria-expanded', 'false'); }
    active = r;
    r.classList.add('is-active');
    $('.row__name', r).setAttribute('aria-expanded', 'true');
    var id = r.dataset.id;
    if (!imgs[id]) {
      var im = document.createElement('img');
      im.className = 'menu__img'; im.src = r.dataset.img; im.alt = r.dataset.name; im.width = 900; im.height = 1125;
      photo.appendChild(im);
      imgs[id] = im;
    }
    Object.keys(imgs).forEach(function (k) { imgs[k].classList.toggle('is-on', k === id); });
  }
  rows.forEach(function (r) {
    r.addEventListener('mouseenter', function () { if (!phone.matches) activate(r); });
    r.addEventListener('focusin', function () { activate(r); });
    $('.row__name', r).addEventListener('click', function () { activate(r); });
  });
  // preload the list photos once the section is near
  var listIO = new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) {
      rows.forEach(function (r) { var i = new Image(); i.src = r.dataset.img; });
      listIO.disconnect();
    }
  }, { rootMargin: '600px' });
  listIO.observe($('#sabores'));
  // while scrolling the list, the row nearest the middle (or under the photo band on a phone) is the active one
  var ticking = false;
  function centerRow() {
    ticking = false;
    var list = $('.menu__list').getBoundingClientRect();
    if (list.bottom < 0 || list.top > innerHeight) return;
    var target = phone.matches ? (innerHeight * 0.38 + 70) : innerHeight * 0.5;
    var best = null, bd = 1e9;
    rows.forEach(function (r) {
      if (r.hidden) return;
      var b = r.getBoundingClientRect();
      var d = Math.abs(b.top + 29 - target);
      if (d < bd) { bd = d; best = r; }
    });
    if (best && bd < 140) activate(best);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(centerRow); } }, { passive: true });

  /* ---------- chips: filter by antojo ---------- */
  $$('.chip').forEach(function (c) {
    c.addEventListener('click', function () {
      $$('.chip').forEach(function (o) { o.setAttribute('aria-pressed', o === c ? 'true' : 'false'); });
      var cat = c.dataset.cat, first = null;
      rows.forEach(function (r) {
        var show = cat === 'all' || r.dataset.cat === cat;
        r.hidden = !show;
        if (show && !first) first = r;
      });
      activate(first);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });

  /* ---------- sedes: tabs, photo, open now (Bogotá time) ---------- */
  var tabs = $$('.tab');
  function bogotaNow() {
    var d = new Date(Date.now() + (new Date().getTimezoneOffset() - 300) * 60000);
    return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
  }
  function toMin(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  function fmt(s) { var m = toMin(s), h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'p. m.' : 'a. m.'; h = h % 12 || 12; return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; }
  function openState(panel) {
    var rules = JSON.parse(panel.dataset.hours), now = bogotaNow(), today = null;
    rules.forEach(function (r) { if (now.day >= r[0] && now.day <= r[1]) today = r; });
    if (today && now.min >= toMin(today[2]) && now.min < toMin(today[3])) return 'Abierto ahora · cierra a las ' + fmt(today[3]);
    if (today && now.min < toMin(today[2])) return 'Cerrado ahora · abre hoy a las ' + fmt(today[2]);
    return 'Cerrado ahora';
  }
  $$('.sede').forEach(function (p) { $('[data-open]', p).textContent = openState(p); });
  function selectTab(t, focus) {
    tabs.forEach(function (o) {
      var on = o === t;
      o.setAttribute('aria-selected', on ? 'true' : 'false');
      o.tabIndex = on ? 0 : -1;
      $('#' + o.getAttribute('aria-controls')).hidden = !on;
    });
    $$('[data-sede-img]').forEach(function (p) { p.classList.toggle('is-on', p.dataset.sedeImg === t.dataset.sede); });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        selectTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
      }
    });
  });

  /* ---------- process videos: load and play only while on screen ---------- */
  var vids = $$('.verb__vid');
  if (!reduce) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src) { v.src = v.dataset.src; }
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else { v.pause(); }
      });
    }, { rootMargin: '200px 0px' });
    vids.forEach(function (v) { vio.observe(v); });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) vids.forEach(function (v) { v.pause(); });
  });

  /* ---------- motion layer ---------- */
  if (reduce || !window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);

  // first screen: the two halves of the headline arrive from opposite sides, the stack rises into place
  var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from('.hero__l1', { xPercent: -8, opacity: .2, duration: .8 }, 0)
    .from('.hero__l2', { xPercent: 8, opacity: .2, duration: .8 }, .06)
    .from('.hero__stage', { y: 120, rotation: -14, opacity: 0, duration: 1.1 }, 0)
    .from('.hero__lead > *', { y: 20, opacity: .25, duration: .6, stagger: .08 }, .3);

  // scrolling out of the hero, the headline opens around the cookie
  gsap.to('.hero__l1', { yPercent: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__l2', { yPercent: 80, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__stage', { scale: 1.12, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // favourites: the close-up settles as it arrives, the card's parts come in one by one
  $$('.fav__frame').forEach(function (f) {
    gsap.fromTo($('.fav__bg img', f), { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'top top', scrub: true } });
    gsap.from($$('.fav__card > *', f), { y: 26, opacity: .25, duration: .7, stagger: .07, ease: 'power2.out', scrollTrigger: { trigger: f, start: 'top 60%', once: true } });
  });

  // generic entrance: heading, then text, then picture
  function rise(sel, trigger) {
    var els = $$(sel);
    if (!els.length) return;
    gsap.from(els, { y: 28, opacity: .25, duration: .8, stagger: .08, ease: 'power2.out', scrollTrigger: { trigger: trigger || els[0], start: 'top 82%', once: true } });
  }
  rise('.menu__title, .menu__intro, .chips', '.menu__list');
  rise('.menu__photo, .box', '.menu__side');
  rise('.story__title span, .story__text > *', '.story__panel');
  gsap.from('.story__photo', { y: 80, scale: .92, opacity: .25, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.story__panel', start: 'top 70%', once: true } });
  rise('.band__note', '.band__note');
  rise('.proof__title, .figure', '.proof__figures');
  rise('.quotes li', '.quotes');
  rise('.visit__card > *', '.visit');
  rise('.foot__mark, .foot__title, .foot__menu li, .foot__info p', '.foot__side');
  gsap.fromTo('.foot__photo img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'top top', scrub: true } });

  // the verbs: each word grows into place as its panel arrives
  $$('.verb').forEach(function (v) {
    gsap.from($('h2', v), { scale: .7, opacity: .25, ease: 'power2.out', scrollTrigger: { trigger: v, start: 'top 85%', end: 'top 25%', scrub: true } });
    gsap.from($('.verb__line', v), { x: -30, opacity: .25, duration: .7, ease: 'power2.out', scrollTrigger: { trigger: v, start: 'top 40%', once: true } });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
