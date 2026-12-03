/* ==========================================================================
   NexaFlow AI — deterministic in-page navigation
   Fixes QA defect 1 (anchors landing far from their section) and defect 2
   (logo / "back to top" not returning to the top).

   Why this exists: the browser's own smooth scrolling animates towards an
   offset calculated at click time, while the "reveal on scroll" observer is
   still changing the page underneath it. On long pages the section can end up
   thousands of pixels off. Here every scroll is driven frame by frame, and the
   destination is re-measured from live layout on every frame, so any shift
   that happens mid-scroll is absorbed instead of overshot.
   ========================================================================== */
(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var main = document.getElementById('main') || document.querySelector('main');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var animationFrame = null;
  var settleTimer = null;

  function headerHeight() {
    return header ? header.getBoundingClientRect().height : 0;
  }

  /* The scroll offset a target should sit at: its box, minus the sticky
     header's height and its own scroll-margin-top breathing room. */
  function scrollOffsetFor(el) {
    var margin = parseFloat(window.getComputedStyle(el).scrollMarginTop);
    if (!isFinite(margin) || margin <= 0) {
      margin = headerHeight() + 14;
    }
    return margin;
  }

  function targetScrollY(el) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - scrollOffsetFor(el);
    var max = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    return Math.max(0, Math.min(Math.round(y), max));
  }

  function stopAnimation() {
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
      settleTimer = null;
    }
  }

  function focusTarget(el) {
    if (!el) return;
    if (!el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '-1');
    }
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      el.focus();
    }
  }

  /* Re-measure a few times after the animation ends so a reveal firing just
     after we arrive cannot leave the heading off-screen. */
  function settle(getY, el, attempts) {
    settleTimer = window.setTimeout(function () {
      var y = getY();
      var off = Math.abs(window.pageYOffset - y);
      if (off > 2) {
        window.scrollTo(0, y);
      }
      if (attempts > 1) {
        settle(getY, el, attempts - 1);
      } else {
        settleTimer = null;
        focusTarget(el);
      }
    }, 90);
  }

  function scrollToY(getY, el) {
    stopAnimation();
    var startY = window.pageYOffset;

    function finish() {
      window.scrollTo(0, getY());
      settle(getY, el, 4);
    }

    if (reduceMotion.matches) {
      window.scrollTo(0, getY());
      if (el) focusTarget(el);
      return;
    }

    var targetY = getY();
    var distance = targetY - startY;
    if (Math.abs(distance) < 2) {
      finish();
      return;
    }

    var duration = Math.min(900, Math.max(220, Math.abs(distance) * 0.55));
    var startedAt = null;

    function step(now) {
      if (startedAt === null) startedAt = now;
      var progress = Math.min(1, (now - startedAt) / duration);
      var eased =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      /* Re-read the live destination every frame: if a reveal or a font load
         changed the layout, we still land on the section, not past it. */
      var liveY = getY();
      var value = progress < 1 ? startY + (liveY - startY) * eased : liveY;
      window.scrollTo(0, Math.round(value));
      if (progress < 1) {
        animationFrame = window.requestAnimationFrame(step);
      } else {
        animationFrame = null;
        finish();
      }
    }

    animationFrame = window.requestAnimationFrame(step);
  }

  function idFromHash(href) {
    if (!href) return '';
    var index = href.indexOf('#');
    if (index === -1) return '';
    return href.slice(index + 1);
  }

  function isBackToTop(link) {
    var hash = idFromHash(link.getAttribute('href'));
    if (hash === 'top' || hash === 'main' || hash === '') return true;
    var label = (link.getAttribute('aria-label') || '') + ' ' + (link.textContent || '');
    if (/back to top/i.test(label)) return true;
    if (header && header.contains(link) && /(brand|logo)/i.test(link.className)) {
      return true;
    }
    return false;
  }

  function targetFor(link) {
    var hash = idFromHash(link.getAttribute('href'));
    if (!hash) return null;
    var el = document.getElementById(hash);
    if (!el) {
      try {
        el = document.querySelector('[name="' + hash.replace(/"/g, '') + '"]');
      } catch (err) {
        el = null;
      }
    }
    return el;
  }

  document.addEventListener(
    'click',
    function (event) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      var link = event.target.closest ? event.target.closest('a[href]') : null;
      if (!link) return;
      if (link.target && link.target !== '_self') return;

      if (isBackToTop(link)) {
        var href = link.getAttribute('href') || '';
        if (href && href.charAt(0) !== '#' && href.charAt(0) !== '') {
          return; /* a real link elsewhere on the site, leave it alone */
        }
        event.preventDefault();
        if (window.location.hash && window.history.replaceState) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        scrollToY(function () {
          return 0;
        }, main);
        /* Move keyboard focus to the top straight away, so the next Tab
           starts at the header rather than the footer we just left. */
        focusTarget(main);
        return;
      }

      var target = targetFor(link);
      if (!target) return;

      event.preventDefault();
      if (window.history.pushState) {
        window.history.pushState(null, '', '#' + target.id);
      } else {
        window.location.hash = '#' + target.id;
      }
      scrollToY(function () {
        return targetScrollY(target);
      }, target);
    },
    false
  );

  /* A hash that is already in the URL when the page loads (shared links) is
     positioned deterministically too, once layout has settled. */
  window.addEventListener('load', function () {
    var hash = idFromHash(window.location.hash);
    if (!hash || hash === 'top') return;
    var target = document.getElementById(hash);
    if (!target) return;
    window.setTimeout(function () {
      window.scrollTo(0, targetScrollY(target));
    }, 60);
  });

  /* Any manual wheel / touch / key scroll cancels our animation so the two
     never fight each other. */
  ['wheel', 'touchstart', 'keydown'].forEach(function (name) {
    window.addEventListener(name, stopAnimation, { passive: true });
  });
})();
