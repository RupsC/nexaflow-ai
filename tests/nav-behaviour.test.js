/* ==========================================================================
   Static + structural checks for in-page navigation (QA round 1 defects 1-3).
   Run with: node tests/nav-behaviour.test.js
   ========================================================================== */
'use strict';

var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

var failures = 0;
function check(name, condition, detail) {
  if (condition) {
    console.log('  ok   ' + name);
  } else {
    failures += 1;
    console.log('  FAIL ' + name + (detail ? ' — ' + detail : ''));
  }
}

console.log('in-page navigation');

/* Defect 1: sticky-header offset for every in-page target. */
check('every section target sets scroll-margin-top for the sticky header',
  /section\[id\][\s\S]{0,80}scroll-margin-top:\s*calc\(var\(--header-h\)/.test(css),
  'no section[id] scroll-margin-top rule found');

check('the header height variable exists', /--header-h:\s*\d+px/.test(css));

check('browser-driven smooth scrolling is off so it cannot fight the script',
  /html\s*\{[^}]*scroll-behavior:\s*auto\s*!important/.test(css),
  'html { scroll-behavior: auto !important } missing');

check('reveal animation never animates layout height',
  !/\.reveal[^{]*\{[^}]*transition:[^}]*\b(height|margin|padding)\b/.test(css) &&
  /\.js \.reveal \{[\s\S]*?transition-property:\s*opacity,\s*transform/.test(css),
  'reveal still transitions layout properties');

check('deterministic scroll script is loaded', /<script src="scroll-fix\.js"/.test(html));
check('scroll script re-measures the target each frame',
  /liveY = getY\(\)/.test(fs.readFileSync(path.join(root, 'scroll-fix.js'), 'utf8')));

/* Defect 2: logo and footer back-to-top. */
var scrollJs = fs.readFileSync(path.join(root, 'scroll-fix.js'), 'utf8');
check('back-to-top handling focuses the page for keyboard users',
  /isBackToTop/.test(scrollJs) && /focusTarget\(main\)/.test(scrollJs));

/* Defect 3: every decorative inline SVG is hidden from assistive tech. */
var svgTags = html.match(/<svg\b[^>]*>/g) || [];
var unlabelled = svgTags.filter(function (tag) {
  if (/role="img"|aria-label|aria-labelledby/.test(tag)) return false;
  return !(/aria-hidden="true"/.test(tag) && /focusable="false"/.test(tag));
});
check('all ' + svgTags.length + ' inline SVGs are decorative or labelled',
  unlabelled.length === 0, unlabelled.join('\n'));

/* The icon-only buttons must still carry their own accessible name. */
var iconButtons = html.match(/<button\b[^>]*>(?:(?!<\/button>)[\s\S])*?<\/button>/g) || [];
var nameless = iconButtons.filter(function (button) {
  var opening = button.slice(0, button.indexOf('>') + 1);
  if (/aria-label=|aria-labelledby=/.test(opening)) return false;
  var text = button.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
  return text === '';
});
check('no icon-only button is left without an accessible name',
  nameless.length === 0, nameless.join('\n'));

if (failures) {
  console.log(failures + ' check(s) failed');
  process.exit(1);
}
console.log('all navigation checks passed');
