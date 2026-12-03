/* ==========================================================================
   Hand-click check (manual QA support, not part of the site bundle).
   Drives a real Chromium with real mouse clicks / taps and records where each
   in-page link lands. Requires: npm i puppeteer-core, Chromium at
   /usr/bin/chromium and the site served at http://localhost:8000/index.html

   Usage: node tests/hand-click-check.js
   ========================================================================== */
'use strict';

var puppeteer = require('puppeteer-core');

var URL = process.env.SITE_URL || 'http://localhost:8000/index.html';
var NAV = ['features', 'how-it-works', 'pricing', 'customers', 'faq', 'contact'];

function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function click(page, selector) {
  return page.$(selector).then(function (el) {
    if (!el) throw new Error('missing ' + selector);
    return el.boundingBox().then(function (box) {
      return page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    });
  });
}

function probe(page, id) {
  return page.evaluate(function (id) {
    var el = document.getElementById(id);
    var heading = el.querySelector('h2, h1') || el;
    var r = el.getBoundingClientRect();
    var h = heading.getBoundingClientRect();
    var headerH = Math.round(document.querySelector('.site-header').getBoundingClientRect().height);
    return {
      scrollY: Math.round(window.scrollY),
      top: Math.round(r.top),
      headTop: Math.round(h.top),
      headerH: headerH,
      visible: h.top >= headerH - 2 && h.top < window.innerHeight,
      hash: location.hash
    };
  }, id);
}

function scrollState(page) {
  return page.evaluate(function () {
    return {
      y: Math.round(window.scrollY),
      focus: document.activeElement.id || document.activeElement.tagName
    };
  });
}

async function desktop(browser) {
  var page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(URL, { waitUntil: 'load' });
  await wait(600);
  console.log('--- 1440x900 nav links (real mouse clicks)');
  for (var i = 0; i < NAV.length; i++) {
    var id = NAV[i];
    await page.evaluate(function () { window.scrollTo(0, 0); });
    await wait(250);
    await click(page, '.site-nav a[href="#' + id + '"]');
    await wait(1400);
    var r = await probe(page, id);
    console.log('  ' + id + ' hash=' + (r.hash || '-') + ' scrollY=' + r.scrollY +
      ' sectionTop=' + r.top + ' headingTop=' + r.headTop + ' navH=' + r.headerH +
      ' ' + (r.visible ? 'HEADING VISIBLE' : '*** NOT VISIBLE ***'));
  }
  await page.evaluate(function () { window.scrollTo(0, 1500); });
  await wait(300);
  await click(page, '.site-header a.brand');
  await wait(1400);
  console.log('  logo click from 1500 ->', JSON.stringify(await scrollState(page)));

  await page.evaluate(function () { window.scrollTo(0, 1500); });
  await wait(300);
  var footerSel = await page.evaluate(function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('footer a'));
    var l = links.filter(function (a) {
      return /back to top/i.test((a.getAttribute('aria-label') || '') + ' ' + a.textContent);
    })[0];
    if (!l) return null;
    l.setAttribute('data-qa-top', '1');
    return '[data-qa-top]';
  });
  if (footerSel) {
    /* A hand-click harness has to bring the footer into view first: the mouse
       can only click where the viewport is. */
    await page.$eval(footerSel, function (el) { el.scrollIntoView({ block: 'center' }); });
    await wait(400);
    var startY = (await scrollState(page)).y;
    await click(page, footerSel);
    await wait(1400);
    console.log('  footer back-to-top from ' + startY + ' ->', JSON.stringify(await scrollState(page)));
  } else {
    console.log('  footer back-to-top link NOT FOUND');
  }
  await page.close();
}

async function mobile(browser) {
  var page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(URL, { waitUntil: 'load' });
  await wait(600);
  console.log('--- 390x844 burger menu (real taps)');
  for (var i = 0; i < NAV.length; i++) {
    var id = NAV[i];
    await page.evaluate(function () { window.scrollTo(0, 0); });
    await wait(250);
    await click(page, '.nav-toggle');
    await wait(450);
    var opened = await page.evaluate(function () {
      return document.querySelector('.site-header').classList.contains('is-open');
    });
    await click(page, '.site-nav a[href="#' + id + '"]');
    await wait(1500);
    var r = await probe(page, id);
    var closed = await page.evaluate(function () {
      return !document.querySelector('.site-header').classList.contains('is-open');
    });
    console.log('  ' + id + ' menuOpened=' + opened + ' menuClosedAfter=' + closed +
      ' scrollY=' + r.scrollY + ' headingTop=' + r.headTop +
      ' ' + (r.visible ? 'HEADING VISIBLE' : '*** NOT VISIBLE ***'));
  }
  await page.evaluate(function () { window.scrollTo(0, 1500); });
  await wait(300);
  await click(page, '.site-header a.brand');
  await wait(1400);
  console.log('  mobile logo click from 1500 ->', JSON.stringify(await scrollState(page)));

  var mFooterSel = await page.evaluate(function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('footer a'));
    var l = links.filter(function (a) {
      return /back to top/i.test((a.getAttribute('aria-label') || '') + ' ' + a.textContent);
    })[0];
    if (!l) return null;
    l.setAttribute('data-qa-top', '1');
    return '[data-qa-top]';
  });
  if (mFooterSel) {
    await page.$eval(mFooterSel, function (el) { el.scrollIntoView({ block: 'center' }); });
    await wait(400);
    var mStartY = (await scrollState(page)).y;
    await click(page, mFooterSel);
    await wait(1400);
    console.log('  mobile footer back-to-top from ' + mStartY + ' ->', JSON.stringify(await scrollState(page)));
  } else {
    console.log('  mobile footer back-to-top link NOT FOUND');
  }
  await page.close();
}

(async function main() {
  var browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  await desktop(browser);
  await mobile(browser);
  await browser.close();
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
