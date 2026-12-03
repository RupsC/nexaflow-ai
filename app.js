/* ==========================================================================
   NexaFlow AI — site behaviour
   No dependencies. Everything here is progressive enhancement: the page works
   (links, form, content) with JavaScript disabled.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header + mobile navigation -------------------------------------------- */
  function initHeader() {
    var header = document.querySelector('.site-header');
    var toggle = document.getElementById('nav-toggle');
    var nav = document.getElementById('primary-nav');
    if (!header) return;

    function onScroll() {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!toggle || !nav) return;

    function setOpen(open) {
      header.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (!header.contains(event.target)) setOpen(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) setOpen(false);
    });
  }

  /* Active section in the nav --------------------------------------------- */
  function initActiveNav() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.site-nav-link'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    var byId = {};
    links.forEach(function (link) {
      var id = link.getAttribute('href').replace('#', '');
      byId[id] = link;
    });

    var sections = Object.keys(byId)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    if (!sections.length) return;

    var visible = {};

    function refresh() {
      var current = null;
      sections.forEach(function (section) {
        if (visible[section.id]) current = section.id;
      });
      links.forEach(function (link) {
        if (current && link === byId[current]) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting;
      });
      refresh();
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* Reveal on scroll ------------------------------------------------------ */
  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach(function (item) { observer.observe(item); });
  }

  /* Pricing: monthly / annual --------------------------------------------- */
  function initBilling() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-billing]'));
    var amounts = Array.prototype.slice.call(document.querySelectorAll('.plan-amount'));
    var metas = Array.prototype.slice.call(document.querySelectorAll('.plan-meta'));
    var note = document.getElementById('billing-note');
    if (!buttons.length) return;

    function apply(period) {
      buttons.forEach(function (button) {
        var active = button.getAttribute('data-billing') === period;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });

      amounts.forEach(function (amount) {
        var value = amount.getAttribute('data-' + period);
        if (value) amount.textContent = value;
      });

      metas.forEach(function (meta) {
        var value = meta.getAttribute('data-' + period);
        if (value) meta.textContent = value;
      });

      if (note) {
        note.textContent = period === 'annual'
          ? 'Annual billing — prices shown per month, charged once a year, 20% cheaper.'
          : 'Billed monthly, cancel any time. Switch to annual and save 20%.';
      }
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        apply(button.getAttribute('data-billing'));
      });
    });

    // Arrow keys move between the two billing options.
    buttons.forEach(function (button, index) {
      button.addEventListener('keydown', function (event) {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        var next = buttons[(index + (event.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length];
        next.focus();
        apply(next.getAttribute('data-billing'));
      });
    });
  }

  /* FAQ accordion --------------------------------------------------------- */
  function initFaq() {
    var triggers = Array.prototype.slice.call(document.querySelectorAll('.faq-trigger'));
    if (!triggers.length) return;

    function panelFor(trigger) {
      return document.getElementById(trigger.getAttribute('aria-controls'));
    }

    function setExpanded(trigger, expanded) {
      var panel = panelFor(trigger);
      trigger.setAttribute('aria-expanded', String(expanded));
      var item = trigger.closest('.faq-item');
      if (item) item.classList.toggle('is-open', expanded);
      if (panel) panel.hidden = !expanded;
    }

    triggers.forEach(function (trigger, index) {
      setExpanded(trigger, trigger.getAttribute('aria-expanded') === 'true');

      trigger.addEventListener('click', function () {
        var expanded = trigger.getAttribute('aria-expanded') === 'true';
        // One open answer at a time keeps the list scannable.
        triggers.forEach(function (other) {
          if (other !== trigger) setExpanded(other, false);
        });
        setExpanded(trigger, !expanded);
      });

      trigger.addEventListener('keydown', function (event) {
        var target = null;
        if (event.key === 'ArrowDown') target = triggers[(index + 1) % triggers.length];
        else if (event.key === 'ArrowUp') target = triggers[(index - 1 + triggers.length) % triggers.length];
        else if (event.key === 'Home') target = triggers[0];
        else if (event.key === 'End') target = triggers[triggers.length - 1];
        if (!target) return;
        event.preventDefault();
        target.focus();
      });
    });
  }

  /* CTA intent → contact form subject ------------------------------------- */
  function initCtaPrefill() {
    var links = Array.prototype.slice.call(document.querySelectorAll('[data-plan]'));
    var subject = document.getElementById('subject');
    var message = document.getElementById('message');
    if (!links.length || !subject) return;

    links.forEach(function (link) {
      link.addEventListener('click', function () {
        var intent = link.getAttribute('data-plan');
        if (!intent) return;
        if (!subject.value.trim()) {
          subject.value = intent;
          subject.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (message && !message.value.trim()) {
          message.dataset.prefill = 'true';
        }
      });
    });
  }

  /* Footer year ----------------------------------------------------------- */
  function initYear() {
    var node = document.querySelector('[data-year]');
    if (node) node.textContent = String(new Date().getFullYear());
  }

  function boot() {
    initHeader();
    initActiveNav();
    initReveal();
    initBilling();
    initFaq();
    initCtaPrefill();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
