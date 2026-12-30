#!/usr/bin/env python3
"""Build Rebel Pro paste files for aifordealers.com (mockup stage, not published)."""
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'highlevel')
os.makedirs(OUT, exist_ok=True)

STAR = 'https://assets.rockstarinfo.com/img/brand/rockstar-designs-star-logo.png'
FOOT = 'https://assets.rockstarinfo.com/img/brand/rockstar-designs-footer-logo.png'
AUDIT = 'https://aiaudit.rockstarinfo.com'
BOOK = 'https://app.rockstarinfo.com/widget/bookings/rockstarai'
DEMOS = 'https://aifordealers.com/choose-your-ai-demo'
CALC = 'https://aifordealers.com/customer-engagement-calculator'

HEAD = '''<!-- Rockstar Rebel Pro v2.0 | aifordealers.com {label} (approved by Mat 2026-12-30, ready to publish) -->
<link rel="preload" href="https://assets.rockstarinfo.com/fonts/Anton-subset.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="https://assets.rockstarinfo.com/rockstarinfo-rebel.css">
<link rel="stylesheet" href="https://assets.rockstarinfo.com/aifordealers-rebel.css">
<script src="https://assets.rockstarinfo.com/rockstar-shared.js" defer></script>
<div class="rs-page rs-afd">
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="rs-i-bolt" viewBox="0 0 64 64"><path d="M36 2 10 36h16l-6 26 30-38H33l7-22z" fill="#D7000F" stroke="#0B0B0B" stroke-width="3" stroke-linejoin="round"/></symbol>
<symbol id="rs-i-inbox" viewBox="0 0 64 64"><path d="M8 34 15 12h34l7 22v20H8V34z" fill="#F3EAD7" stroke="#0B0B0B" stroke-width="3" stroke-linejoin="round"/><path d="M8 34h16l4 7h8l4-7h16" fill="none" stroke="#0B0B0B" stroke-width="3" stroke-linejoin="round"/><path d="M32 6v20m-8-8 8 8 8-8" fill="none" stroke="#D7000F" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="rs-i-target" viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#F3EAD7" stroke="#0B0B0B" stroke-width="3"/><circle cx="32" cy="32" r="17" fill="#D7000F" stroke="#0B0B0B" stroke-width="3"/><circle cx="32" cy="32" r="7" fill="#F3EAD7" stroke="#0B0B0B" stroke-width="3"/><path d="M32 32 58 6" stroke="#0B0B0B" stroke-width="4" stroke-linecap="round"/><path d="M50 4h10v10" fill="none" stroke="#0B0B0B" stroke-width="4"/></symbol>
</defs></svg>
<div class="rs-topbar">
  <div class="rs-wrap">
    <span><span class="rs-tl"><b>RockstarAI for Automotive</b> &middot; </span>Communicate Better.</span>
    <span><b>&#9733; Average response: 12 seconds</b></span>
  </div>
</div>
<nav class="rs-nav" aria-label="Main" data-rs-rebel-part="nav" data-rs-site="aifordealers">
  <div class="rs-wrap rs-nav__inner">
    <a class="rs-brand" href="https://aifordealers.com/">
      <img src="''' + STAR + '''" alt="Rockstar Designs star logo" width="160" height="154" decoding="async" style="height:auto">
      <span><span class="rs-brand__name">RockstarAI for Automotive</span><span class="rs-brand__tag">by Rockstar Designs</span></span>
    </a>
    <button class="rs-burger" type="button" aria-label="Open menu" aria-expanded="false"><span></span></button>
    <ul class="rs-menu">
      <li class="rs-has-drop">
        <button type="button" aria-expanded="false">AI Tools</button>
        <ul class="rs-drop">
          <li><a href="https://aifordealers.com/rockstarai-sales">RockstarAI Sales</a></li>
          <li><a href="https://aifordealers.com/rockstarai-bdc">RockstarAI BDC</a></li>
          <li><a href="https://aifordealers.com/rockstarai-service">RockstarAI Service</a></li>
          <li><a href="https://aifordealers.com/rockstarai-reception">RockstarAI Reception</a></li>
          <li><a href="https://aifordealers.com/automotive-call-coaching">RockstarAI Call Coach</a></li>
          <li><a href="''' + CALC + '''">Engagement Calculator</a></li>
        </ul>
      </li>
      <li><a href="https://aifordealers.com/automotive-ai-comparison-page">Compare AI</a></li>
      <li><a href="''' + DEMOS + '''">AI Demos</a></li>
      <li><a href="https://aifordealers.com/pricing">Pricing</a></li>
      <li><a href="https://aifordealers.com/contact">Contact</a></li>
      <li><a href="https://rockstarinfo.com/blog" target="_blank" rel="noopener">Blog</a></li>
      <li><a class="rs-btn rs-btn--red rs-btn--sm" data-rs-cta="audit" href="''' + AUDIT + '''" target="_blank" rel="noopener">Free Instant AI Audit</a></li>
    </ul>
  </div>
</nav>
'''

FOOTER = '''<footer class="rs-footer" data-rs-rebel-part="footer" data-rs-site="aifordealers">
  <div class="rs-wrap">
    <div class="rs-fgrid">
      <div>
        <img class="rs-footer__logo" src="''' + FOOT + '''" alt="Rockstar Designs" width="160" height="154" loading="lazy" decoding="async" style="height:auto">
        <div class="rs-d" style="font-size:26px;letter-spacing:.03em">Communicate Better.</div>
        <p style="color:#9F988B;font-size:14px;margin:8px 0 0">RockstarAI for Automotive is a Rockstar Designs company.</p>
      </div>
      <div>
        <h4>AI Tools</h4>
        <ul>
          <li><a href="https://aifordealers.com/rockstarai-sales">RockstarAI Sales</a></li>
          <li><a href="https://aifordealers.com/rockstarai-bdc">RockstarAI BDC</a></li>
          <li><a href="https://aifordealers.com/rockstarai-service">RockstarAI Service</a></li>
          <li><a href="https://aifordealers.com/rockstarai-reception">RockstarAI Reception</a></li>
          <li><a href="https://aifordealers.com/automotive-call-coaching">RockstarAI Call Coach</a></li>
          <li><a href="''' + CALC + '''">Engagement Calculator</a></li>
          <li><a href="''' + DEMOS + '''">AI Demos</a></li>
          <li><a href="https://aifordealers.com/voicedemo">Voice Demo</a></li>
        </ul>
      </div>
      <div>
        <h4>Dealers</h4>
        <ul>
          <li><a href="https://aifordealers.com/">Home</a></li>
          <li><a href="https://aifordealers.com/rockstar-tech-page">AI Tools Overview</a></li>
          <li><a href="https://aifordealers.com/automotive-ai-comparison-page">Compare AI</a></li>
          <li><a href="https://aifordealers.com/pricing">Pricing</a></li>
          <li><a href="https://aifordealers.com/best-ai-for-car-dealerships">Buyer Guide</a></li>
          <li><a href="https://aifordealers.com/dealership-ai-faq">FAQ</a></li>
          <li><a href="https://aifordealers.com/dealer-results">Dealer Results</a></li>
          <li><a href="https://aifordealers.com/about">About</a></li>
          <li><a href="https://aifordealers.com/contact">Contact</a></li>
          <li><a href="https://rockstarinfo.com/blog" target="_blank" rel="noopener">Rockstar Blog</a></li>
        </ul>
      </div>
      <div>
        <h4>Our Brands</h4>
        <ul>
          <li><a href="https://rockstarinfo.com">Rockstar Designs</a></li>
          <li><a href="https://aiforpowersports.com">Powersports</a></li>
          <li><a href="https://getrockstarai.com">Business</a></li>
          <li><a href="https://localchurchgathering.app">Churches</a></li>
          <li style="margin-top:10px">2222 W Grand River Ave,<br>STE A, Okemos, MI 48864</li>
        </ul>
      </div>
    </div>
    <div class="rs-fbot">
      <div>&copy; <span class="rs-year">2026</span> Rockstar Designs LLC. All rights reserved.</div>
      <div>
        <a href="https://rockstarinfo.com/privacy-policy">Privacy Policy</a> &middot;
        <a href="https://rockstarinfo.com/tos">Terms of Service</a> &middot;
        <a href="https://rockstarinfo.com/eula">End User License</a> &middot;
        <a href="https://rockstarinfo.com/disclaimer">Legal Disclaimer</a> &middot;
        <a href="https://rockstarinfo.com/cookie-compliance-policy">Cookie Compliance</a>
      </div>
    </div>
    <p class="rs-disc">Standard messaging and data rates may apply when using SMS and voice services. Promotional pricing discounts are for new customers only and may be extended to returning customers at the sole discretion of Rockstar Designs LLC.</p>
  </div>
</footer>
<button class="rs-top" type="button" aria-label="Back to top">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
</button>
</div>
<script>
(function () {
  var page = document.querySelector('.rs-page');
  if (!page) return;
  var nav = page.querySelector('.rs-nav');
  var burger = page.querySelector('.rs-burger');
  var drops = page.querySelectorAll('.rs-has-drop');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open);
    });
  }
  drops.forEach(function (d) {
    var btn = d.querySelector('button');
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var wasOpen = d.classList.contains('is-open');
      drops.forEach(function (x) { x.classList.remove('is-open'); var b = x.querySelector('button'); if (b) b.setAttribute('aria-expanded', 'false'); });
      if (!wasOpen) { d.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
    d.addEventListener('mouseenter', function () { if (window.innerWidth > 960) d.classList.add('is-open'); });
    d.addEventListener('mouseleave', function () { if (window.innerWidth > 960) d.classList.remove('is-open'); });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.rs-has-drop')) drops.forEach(function (x) { x.classList.remove('is-open'); });
  });
  page.querySelectorAll('.rs-menu a').forEach(function (a) {
    a.addEventListener('click', function () { if (nav) nav.classList.remove('is-open'); });
  });
  var top = page.querySelector('.rs-top');
  if (top) {
    window.addEventListener('scroll', function () { top.classList.toggle('is-visible', window.scrollY > 700); }, { passive: true });
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
  var y = page.querySelector('.rs-year');
  if (y) y.textContent = new Date().getFullYear();
})();
</script>
'''

def poster_foot(right):
    return ('      <div class="rs-poster__foot">\n'
            '        <span class="rs-poster__brand"><img src="' + FOOT + '" alt="" width="160" height="154" loading="lazy" decoding="async" style="height:auto"><span>RockstarAI</span></span>\n'
            '        <span>' + right + '</span>\n'
            '      </div>\n')
