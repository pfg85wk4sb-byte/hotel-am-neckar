/* =========================================================================
   Hotel am Neckar — main.js
   Lenis + GSAP/ScrollTrigger Motion, Navigation, Formular, Karte.
   Alle Animationen laufen nur ohne "prefers-reduced-motion: reduce".
   ========================================================================= */

(function () {
  'use strict';

  var html = document.documentElement;
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var prefersReduced = reduceQuery.matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var motionOn = !prefersReduced && hasGsap;

  var lenis = null;
  var header = document.querySelector('[data-header]');
  var burger = document.querySelector('[data-burger]');
  var menu = document.querySelector('[data-menu]');
  var menuOpen = false;

  /* ------------------------------------------------------------ Hilfsmittel */

  function headerOffset() {
    return (header ? header.offsetHeight : 72) + 8;
  }

  function toArray(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  /* ------------------------------------------------------- Lenis + GSAP Setup */

  if (motionOn) {
    gsap.registerPlugin(ScrollTrigger);

    if (typeof window.Lenis !== 'undefined') {
      lenis = new Lenis({
        lerp: 0.1,
        wheelMultiplier: 1,
        smoothWheel: true
      });

      lenis.on('scroll', ScrollTrigger.update);

      gsap.ticker.add(function (time) {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }
  } else {
    html.classList.remove('has-motion');
  }
  html.classList.add('motion-ready');

  /* ------------------------------------------------------------- Kopfzeile */

  var lastY = window.scrollY || 0;

  function handleScroll(y) {
    if (!header) { return; }
    if (typeof y !== 'number' || isNaN(y)) { y = window.scrollY || 0; }

    if (y > 80) { header.classList.add('is-solid'); }
    else { header.classList.remove('is-solid'); }

    var delta = y - lastY;

    if (!menuOpen && y > 260 && delta > 4) {
      header.classList.add('is-hidden');
    } else if (delta < -4 || y <= 260) {
      header.classList.remove('is-hidden');
    }

    lastY = y;
  }

  if (lenis) {
    lenis.on('scroll', function (e) {
      var y = e && typeof e.animatedScroll === 'number' ? e.animatedScroll : (e && e.scroll);
      handleScroll(y);
    });
  }
  window.addEventListener('scroll', function () { handleScroll(window.scrollY); }, { passive: true });
  handleScroll(window.scrollY || 0);

  /* ----------------------------------------------------------- Mobile-Menü */

  function setBurgerLabel(open) {
    if (!burger) { return; }
    var label = burger.querySelector('.burger__label');
    if (label) { label.textContent = open ? 'Schließen' : 'Menü'; }
    burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  }

  function openMenu() {
    if (!menu || !burger) { return; }
    menuOpen = true;
    menu.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    setBurgerLabel(true);
    if (header) { header.classList.remove('is-hidden'); }
    if (lenis) { lenis.stop(); }
    window.requestAnimationFrame(function () { menu.classList.add('is-open'); });
  }

  function closeMenu(focusBurger) {
    if (!menu || !burger) { return; }
    menuOpen = false;
    menu.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    setBurgerLabel(false);
    if (lenis) { lenis.start(); }
    window.setTimeout(function () {
      if (!menuOpen) { menu.hidden = true; }
    }, 320);
    if (focusBurger) { burger.focus(); }
  }

  if (burger && menu) {
    setBurgerLabel(false);
    burger.addEventListener('click', function () {
      if (menuOpen) { closeMenu(false); } else { openMenu(); }
    });

    toArray('[data-menu-link]', menu).forEach(function (link) {
      link.addEventListener('click', function () { closeMenu(false); });
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && menuOpen) { closeMenu(true); }
  });

  window.addEventListener('resize', function () {
    if (menuOpen && window.innerWidth >= 1080) { closeMenu(false); }
  });

  /* ------------------------------------------------------- Anker-Navigation */

  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link) { return; }

    var hash = link.getAttribute('href');
    if (!hash || hash === '#' || link.hasAttribute('download')) { return; }
    if (link.classList.contains('skip-link')) { return; }

    var target = document.querySelector(hash);
    if (!target) { return; }

    if (menuOpen) { closeMenu(false); }

    if (lenis) {
      event.preventDefault();
      lenis.scrollTo(target, { offset: -headerOffset(), duration: 1.1 });
      if (history.replaceState) { history.replaceState(null, '', hash); }
    }
  });

  /* -------------------------------------------------------------- Fußzeile */

  var yearEl = document.querySelector('[data-year]');
  if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }

  /* ------------------------------------------------------------- Motion */

  function initMotion() {
    /* --- Hero-Sequenz --- */
    var heroLines = toArray('.hero__title .line__inner');
    var heroFades = toArray('[data-hero-fade]');

    /* y: 0 ist wichtig — sonst rechnet GSAP den CSS-Startwert (translate3d)
       zusätzlich zum yPercent-Wert ein und die Zeile bleibt maskiert. */
    if (heroLines.length) { gsap.set(heroLines, { y: 0, yPercent: 105 }); }
    if (heroFades.length) { gsap.set(heroFades, { opacity: 0, y: 16, yPercent: 0 }); }

    var heroTl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.1 });

    if (heroLines.length) {
      heroTl.to(heroLines, { yPercent: 0, duration: 0.9, stagger: 0.12 });
    }
    if (heroFades.length) {
      heroTl.to(heroFades, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 }, '-=0.45');
    }

    /* --- Hero-Parallax + nachdunkelndes Overlay --- */
    var heroImg = document.querySelector('[data-hero-img]');
    var heroScrim = document.querySelector('.hero__scrim');
    var hero = document.querySelector('.hero');

    if (hero && heroImg) {
      gsap.to(heroImg, {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    if (hero && heroScrim) {
      gsap.fromTo(heroScrim, { opacity: 0.92 }, {
        opacity: 1,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    /* --- Section-Reveals --- */
    var reveals = toArray('[data-reveal]');
    if (reveals.length) { gsap.set(reveals, { opacity: 0, y: 24, yPercent: 0 }); }

    toArray('[data-reveal-group]').forEach(function (group) {
      var items = toArray('[data-reveal]', group);
      if (!items.length) { return; }
      gsap.to(items, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: 'power2.out',
        stagger: 0.08,
        scrollTrigger: { trigger: group, start: 'top 82%', once: true }
      });
    });

    reveals.forEach(function (el) {
      if (el.closest('[data-reveal-group]')) { return; }
      gsap.to(el, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    /* --- Zähler --- */
    toArray('[data-count]').forEach(function (el) {
      var end = parseFloat(el.getAttribute('data-count'));
      if (isNaN(end)) { return; }
      var counter = { value: 0 };

      gsap.to(counter, {
        value: end,
        duration: 1.4,
        ease: 'power2.out',
        snap: { value: 1 },
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onStart: function () { el.textContent = '0'; },
        onUpdate: function () { el.textContent = String(Math.round(counter.value)); },
        onComplete: function () { el.textContent = String(end); }
      });
    });

    /* --- Bild-Parallax --- */
    toArray('[data-parallax]').forEach(function (el) {
      var amount = parseFloat(el.getAttribute('data-parallax')) || 6;
      var trigger = el.closest('section') || el.parentNode;

      gsap.fromTo(el, { yPercent: -amount }, {
        yPercent: amount,
        ease: 'none',
        scrollTrigger: { trigger: trigger, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    /* --- Wellen-Divider zeichnen --- */
    toArray('[data-wave]').forEach(function (svg) {
      var paths = toArray('path', svg);
      if (!paths.length) { return; }
      gsap.fromTo(paths, { strokeDashoffset: 1 }, {
        strokeDashoffset: 0,
        duration: 1.6,
        ease: 'power2.out',
        stagger: 0.18,
        scrollTrigger: { trigger: svg, start: 'top 92%', once: true }
      });
    });

    /* --- Umgebung: horizontal gepinnt (nur Desktop) --- */
    var section = document.querySelector('[data-hscroll]');
    var track = document.querySelector('[data-hscroll-track]');

    if (section && track) {
      var mm = gsap.matchMedia();

      mm.add('(min-width: 900px)', function () {
        var bar = section.querySelector('[data-hscroll-bar]');
        var hint = section.querySelector('.hscroll__hint');

        var distance = function () {
          return Math.max(0, track.scrollWidth - window.innerWidth);
        };

        var tween = gsap.to(track, {
          x: function () { return -distance(); },
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: function () { return '+=' + distance(); },
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: function (self) {
              if (bar) { gsap.set(bar, { scaleX: self.progress }); }
              if (hint) { gsap.set(hint, { opacity: 1 - Math.min(1, self.progress * 2.2) }); }
            }
          }
        });

        return function () {
          if (tween.scrollTrigger) { tween.scrollTrigger.kill(true); }
          tween.kill();
          gsap.set(track, { clearProps: 'transform' });
          if (bar) { gsap.set(bar, { clearProps: 'transform' }); }
          if (hint) { gsap.set(hint, { clearProps: 'opacity' }); }
        };
      });
    }

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  if (motionOn) {
    var started = false;
    var start = function () {
      if (started) { return; }
      started = true;
      initMotion();
    };

    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(start);
      window.setTimeout(start, 1200);
    } else {
      start();
    }
  }

  /* -------------------------------------------------------------- Formular */

  var form = document.querySelector('[data-form]');

  if (form) {
    var status = form.querySelector('[data-form-status]');
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.innerHTML : '';

    var messages = {
      name: { valueMissing: 'Bitte geben Sie Ihren Namen an.' },
      vorname: { valueMissing: 'Bitte geben Sie Ihren Vornamen an.' },
      email: {
        valueMissing: 'Bitte geben Sie Ihre E-Mail-Adresse an.',
        typeMismatch: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'
      },
      telefon: { patternMismatch: 'Bitte prüfen Sie die Telefonnummer.' },
      anfrage: { valueMissing: 'Bitte beschreiben Sie kurz Ihre Anfrage.' },
      datenschutz: { valueMissing: 'Bitte bestätigen Sie die Einwilligung, damit wir Ihnen antworten dürfen.' }
    };

    var fields = ['name', 'vorname', 'email', 'telefon', 'anfrage', 'datenschutz']
      .map(function (id) { return form.querySelector('#' + id); })
      .filter(Boolean);

    form.noValidate = true;

    function messageFor(field) {
      var set = messages[field.id] || {};
      var v = field.validity;
      if (v.valid) { return ''; }
      if (v.valueMissing) { return set.valueMissing || 'Bitte füllen Sie dieses Feld aus.'; }
      if (v.typeMismatch) { return set.typeMismatch || 'Bitte prüfen Sie diese Eingabe.'; }
      if (v.patternMismatch) { return set.patternMismatch || 'Bitte prüfen Sie diese Eingabe.'; }
      if (v.tooShort) { return 'Bitte geben Sie etwas mehr Text ein.'; }
      return 'Bitte prüfen Sie diese Eingabe.';
    }

    function showFieldError(field, message) {
      var wrap = field.closest('.field');
      var errorEl = form.querySelector('[data-error-for="' + field.id + '"]');

      if (errorEl) { errorEl.textContent = message; }
      if (wrap) {
        if (message) { wrap.classList.add('is-invalid'); }
        else { wrap.classList.remove('is-invalid'); }
      }
      if (message) { field.setAttribute('aria-invalid', 'true'); }
      else { field.removeAttribute('aria-invalid'); }
    }

    function validateField(field) {
      var message = messageFor(field);
      showFieldError(field, message);
      return !message;
    }

    fields.forEach(function (field) {
      field.addEventListener('blur', function () { validateField(field); });
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') { validateField(field); }
      });
      field.addEventListener('change', function () {
        if (field.type === 'checkbox') { validateField(field); }
      });
    });

    function setStatus(text, isError) {
      if (!status) { return; }
      status.textContent = text;
      if (isError) { status.classList.add('is-error'); }
      else { status.classList.remove('is-error'); }
    }

    function setBusy(busy) {
      if (!submitBtn) { return; }
      submitBtn.disabled = busy;
      if (busy) { submitBtn.textContent = 'Wird gesendet …'; }
      else { submitBtn.innerHTML = submitLabel; }
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var firstInvalid = null;
      fields.forEach(function (field) {
        if (!validateField(field) && !firstInvalid) { firstInvalid = field; }
      });

      if (firstInvalid) {
        setStatus('Bitte prüfen Sie die markierten Felder.', true);
        firstInvalid.focus();
        return;
      }

      /* Honeypot: still bestätigen, nichts versenden. */
      var honey = form.querySelector('#website');
      if (honey && honey.value !== '') {
        setStatus('Vielen Dank für Ihre Anfrage.', false);
        return;
      }

      setStatus('', false);
      setBusy(true);

      var payload = new FormData(form);

      window.fetch(form.getAttribute('action'), {
        method: 'POST',
        body: payload,
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      })
        .then(function (response) {
          if (!response.ok) { throw new Error('HTTP ' + response.status); }
          return response.text();
        })
        .then(function () {
          setBusy(false);
          form.reset();
          fields.forEach(function (field) { showFieldError(field, ''); });
          setStatus('Vielen Dank für Ihre Anfrage. Wir melden uns so schnell wie möglich bei Ihnen.', false);
        })
        .catch(function () {
          setBusy(false);
          setStatus('Demo-Modus: Lokal wird keine E-Mail versendet. Auf dem Server geht Ihre Anfrage an info@hotelamneckar.de – Ihre Eingaben bleiben hier erhalten.', false);
        });
    });
  }

  /* ------------------------------------------------- Karte (Zwei-Klick) */

  var mapButton = document.querySelector('[data-map-load]');
  var mapFrame = document.querySelector('[data-map-frame]');
  var mapPlaceholder = document.querySelector('[data-map-placeholder]');

  if (mapButton && mapFrame) {
    mapButton.addEventListener('click', function () {
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.google.com/maps?q=Neckartailfinger+Str.+26%2F1%2C+72622+N%C3%BCrtingen&hl=de&z=15&output=embed';
      iframe.title = 'Google-Maps-Karte mit dem Standort des Hotel am Neckar';
      iframe.loading = 'lazy';
      iframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      iframe.setAttribute('allowfullscreen', '');

      mapFrame.appendChild(iframe);
      mapFrame.hidden = false;
      if (mapPlaceholder) { mapPlaceholder.hidden = true; }
      if (motionOn && window.ScrollTrigger) { ScrollTrigger.refresh(); }
    });
  }

  /* --------------------------------------------------- PWA: Service Worker */

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline-Komfort ist optional */ });
    });
  }
})();
