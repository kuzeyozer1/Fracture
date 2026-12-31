/* Fracture SMP site: shared behaviour for every page. No libraries. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SERVER = 'fracture2.mcsh.gg';
  var REPO = 'kuzeyozer1/kuzey-arcade2';

  // ---------------------------------------------------------------- menu (phones)
  var nav = $('.nav'), btn = $('.menu-btn');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '✕' : '☰';
    });
    $$('.links a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); btn.textContent = '☰'; btn.setAttribute('aria-expanded', 'false'); }); });
  }

  // ---------------------------------------------------------------- toast + copy
  var toastEl = $('#toast');
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }
  function copy(text, msg) {
    var done = function () { toast(msg || 'Copied!'); };
    try {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, fallback); return; }
    } catch (e) { /* use the fallback */ }
    fallback();
    function fallback() {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      document.body.removeChild(t); done();
    }
  }
  $$('[data-copy]').forEach(function (el) {
    el.addEventListener('click', function () { copy(el.getAttribute('data-copy'), el.getAttribute('data-copy-msg') || 'Copied! Paste it in Add Server'); });
  });
  window.FR = { copy: copy, toast: toast, $: $, $$: $$ };

  // ---------------------------------------------------------------- live server status
  var stEls = $$('[data-status]');
  if (stEls.length) {
    var show = function (on, n, max, ver) {
      stEls.forEach(function (el) {
        el.classList.remove('on', 'off');
        el.classList.add(on ? 'on' : 'off');
        var t = el.querySelector('.st-txt') || el;
        t.textContent = on ? 'Online now · ' + n + '/' + max + ' playing' + (ver ? ' · ' + ver : '') : 'Asleep right now · joining wakes it up';
      });
    };
    fetch('https://api.mcstatus.io/v2/status/java/' + SERVER, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        // The host answers for a sleeping server too ("This server is currently offline. Join to start server"),
        // with a version name that has no number in it, so treat that as asleep.
        var motd = ((d.motd && d.motd.clean) || '').toLowerCase();
        var ver = (d.version && d.version.name_clean) || '';
        var awake = !!d.online && !/offline|join to start|sleeping/.test(motd) && /\d/.test(ver);
        show(awake, (d.players && d.players.online) || 0, (d.players && d.players.max) || 0, ver);
      })
      .catch(function () {
        fetch('https://api.mcsrvstat.us/3/' + SERVER).then(function (r) { return r.json(); })
          .then(function (d) {
            var motd = ((d.motd && d.motd.clean) || []).join(' ').toLowerCase();
            show(!!d.online && !/offline|join to start|sleeping/.test(motd) && /\d/.test(d.version || ''), (d.players && d.players.online) || 0, (d.players && d.players.max) || 0, d.version);
          })
          .catch(function () { stEls.forEach(function (el) { var t = el.querySelector('.st-txt') || el; t.textContent = 'Server: ' + SERVER; }); });
      });
  }

  // ---------------------------------------------------------------- newest downloads
  // The jars are built by GitHub Actions in the code repository and put on its Releases page.
  // The links in the HTML already point at the current files; this keeps them right after a new release.
  var RELS = {
    mod: { tag: 'fracture-smp-latest', re: /^fracture-smp-(\d[\d.]*)\.jar$/ },
    paper: { tag: 'fracture-paper-latest', re: /^fracture-paper-(\d[\d.]*)\.jar$/ }
  };
  function newer(a, b) { // "2.10.0" is newer than "2.9.1"
    var x = a.split('.'), y = b.split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d > 0; }
    return false;
  }
  function applyRel(kind, info) {
    if (!info) return;
    // the page may already link a newer jar hosted on this site; only switch to a release that is newer still
    var cur = $('[data-ver="' + kind + '"]');
    if (cur && !newer(info.v, cur.textContent.trim())) return;
    $$('[data-dl="' + kind + '"]').forEach(function (a) { a.href = info.url; });
    $$('[data-ver="' + kind + '"]').forEach(function (s) { s.textContent = info.v; });
  }
  Object.keys(RELS).forEach(function (kind) {
    if (!$('[data-dl="' + kind + '"],[data-ver="' + kind + '"]')) return;
    var key = 'fr-rel-' + kind, cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) { /* ignore */ }
    if (cached) { applyRel(kind, cached); return; }
    fetch('https://api.github.com/repos/' + REPO + '/releases/tags/' + RELS[kind].tag)
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        var best = null;
        (d.assets || []).forEach(function (as) {
          var m = RELS[kind].re.exec(as.name);
          if (m && (!best || newer(m[1], best.v))) best = { v: m[1], url: as.browser_download_url };
        });
        if (best) { applyRel(kind, best); try { sessionStorage.setItem(key, JSON.stringify(best)); } catch (e) { /* ignore */ } }
      })
      .catch(function () { /* keep the links that are in the page */ });
  });

  // ---------------------------------------------------------------- which download fits this device
  var ua = navigator.userAgent || '';
  var touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  var device = /iPhone|iPad|iPod|Android/i.test(ua) || touchMac ? 'bedrock' : 'mod';
  document.documentElement.setAttribute('data-device', device);
  var pick = $('[data-plat="' + device + '"]');
  if (pick && $('.plats')) pick.classList.add('pick');
  $$('[data-smart-dl]').forEach(function (a) {
    if (device === 'bedrock') {
      a.innerHTML = a.getAttribute('data-bedrock-label') || '⬇ Download for Bedrock';
      a.href = a.getAttribute('data-bedrock-href') || a.href;
    }
  });

  // ---------------------------------------------------------------- tabs helper (home page)
  window.FR.tabs = function (box, list, render) {
    if (!box) return;
    list.forEach(function (it, i) {
      var b = document.createElement('button');
      b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = it.tab;
      b.setAttribute('aria-selected', 'false');
      b.addEventListener('click', function () {
        $$('.tab', box).forEach(function (c) { c.setAttribute('aria-selected', 'false'); });
        b.setAttribute('aria-selected', 'true');
        render(it, i);
      });
      box.appendChild(b);
    });
    box.firstChild.click();
  };

  // ---------------------------------------------------------------- reveal on scroll
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  // ---------------------------------------------------------------- table of contents highlight (guides)
  var toc = $$('.toc a[href^="#"]');
  if (toc.length && 'IntersectionObserver' in window) {
    var map = {};
    toc.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        toc.forEach(function (a) { a.classList.remove('on'); });
        var a = map[e.target.id];
        if (a) { a.classList.add('on'); if (a.scrollIntoView && innerWidth < 900) a.parentNode.scrollLeft = a.offsetLeft - 20; }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) tio.observe(s); });
  }
})();
