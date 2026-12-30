from home_body import *

SALES = '''
<header class="rs-shero rs-stripes-ink">
  <div class="rs-wrap">
    <div>
      <div class="rs-stamp rs-stamp--cream">RockstarAI Sales</div>
      <h1 class="rs-d">Your showroom<br>never stops<br><span class="rs-red">selling.</span></h1>
      <p class="rs-lead">RockstarAI Sales answers inventory, trade and payment questions the second they come in by text, phone or web chat, then books the test drive before the shopper opens another tab. It sends conversations to your CRM.</p>
      <div class="rs-btns">
        <a class="rs-btn rs-btn--red rs-arrow" data-rs-cta="audit" href="''' + AUDIT + '''" target="_blank" rel="noopener">Free Instant AI Audit</a>
        <a class="rs-btn rs-btn--ghost" data-rs-cta="meeting" href="''' + BOOK + '''" target="_blank" rel="noopener">Book a Meeting</a>
        <a class="rs-btn rs-btn--ghost" href="''' + DEMOS + '''">Try the Demos</a>
      </div>
      <div class="rs-creds"><span>Average response: 12 seconds</span><span>Books test drives 24/7</span><span>Hands buyers to your team</span></div>
    </div>
    <div class="rs-poster rs-stripes-red">
      <div class="rs-poster__bar"><span>Your Dealership</span><span>Text Message</span></div>
      <div class="rs-pcard">
        <div class="rs-pcard__top"><span>Saturday Night</span><span>8:14 PM</span></div>
        <div class="rs-chat">
          <div class="rs-bub rs-bub--them">Is the F150 still available?</div>
          <div class="rs-bub rs-bub--ai">Yes! The blue XLT, stock #F24891. Are you trading anything in?</div>
          <div class="rs-bub rs-bub--them">2019 Accord, 61k miles</div>
          <div class="rs-bub rs-bub--ai">Got it. Want to see the F150 tomorrow at 10:00 or 1:00?</div>
          <div class="rs-bub rs-bub--them">10 works</div>
        </div>
        <div class="rs-pcard__foot">
          <div class="rs-big">12 SEC<small>Average response</small></div>
          <span class="rs-tag">Test drive booked</span>
        </div>
      </div>
''' + poster_foot('RockstarAI Sales') + '''    </div>
  </div>
</header>

<section class="rs-sec rs-paper">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">The problem</span>
      <h2 class="rs-d">Shoppers want answers now. <span class="rs-red">Your team is busy selling.</span></h2>
      <p>The questions that decide deals come in at the worst possible times. Every one that waits is a buyer shopping somewhere else.</p>
    </div>
    <div class="rs-steps">
      <div class="rs-step"><span class="rs-step__num">01</span><h3 class="rs-d">Your best people are with customers</h3><p>When the floor is busy, the phone and the texts wait. That's exactly when the next buyer reaches out.</p></div>
      <div class="rs-step"><span class="rs-step__num">02</span><h3 class="rs-d">Shoppers shop after hours</h3><p>Nights and weekends are when buyers have time to browse, and when nobody is there to answer.</p></div>
      <div class="rs-step"><span class="rs-step__num">03</span><h3 class="rs-d">First to respond usually wins</h3><p>The buyer who gets a real answer first is the buyer who books first.</p></div>
    </div>
  </div>
</section>

<section class="rs-sec rs-cream">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Same moment. Two stores.</span>
      <h2 class="rs-d">A shopper asks about an F150 <span class="rs-red">at 8:14 PM on Saturday.</span></h2>
    </div>
    <div class="rs-vs">
      <div class="rs-vs__col rs-vs__col--win">
        <div class="rs-vs__top"><h3 class="rs-d">With RockstarAI Sales</h3><span class="rs-badge rs-badge--red">Won</span></div>
        <div class="rs-vs__result">Test drive booked in 6 minutes</div>
        <ol class="rs-clock">
          <li><b>8:14 PM</b><div>Shopper texts: "Is the F150 still available?"</div></li>
          <li><b>8:14 PM</b><div>RockstarAI confirms stock #F24891 and asks about a trade.</div></li>
          <li><b>8:17 PM</b><div>Trade captured: 2019 Accord, 61k miles.</div></li>
          <li><b>8:20 PM</b><div>Test drive booked for 10:00 AM. Your team gets the notes.</div></li>
        </ol>
      </div>
      <div class="rs-vs__col rs-vs__col--lose">
        <div class="rs-vs__top"><h3 class="rs-d">Without it</h3><span class="rs-badge rs-badge--gray">Lost</span></div>
        <div class="rs-vs__result">Monday voicemail, deal gone</div>
        <ol class="rs-clock">
          <li><b>8:14 PM</b><div>Same shopper, same question.</div></li>
          <li><b>8:14 PM</b><div>Nobody's there. The text sits.</div></li>
          <li><b>Sunday</b><div>The shopper test drives at another store.</div></li>
          <li><b>Monday</b><div>Your rep calls back. "We already bought, thanks."</div></li>
        </ol>
      </div>
    </div>
  </div>
</section>

<section class="rs-sec rs-dark">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">What it does</span>
      <h2 class="rs-d">Everything a great salesperson does <span class="rs-red">before the handshake.</span></h2>
    </div>
    <div class="rs-grid3">
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">01</span><h3 class="rs-d">Live inventory answers</h3><p>Answers availability, trims, colors and features from your inventory feed.</p></div>
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">02</span><h3 class="rs-d">Trade capture</h3><p>Collects year, make, model and miles so your appraiser is ready before they arrive.</p></div>
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">03</span><h3 class="rs-d">Payment conversations</h3><p>Sends the Customer Engagement Calculator so buyers pick a payment they like.</p></div>
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">04</span><h3 class="rs-d">Test drives booked</h3><p>Books the appointment, confirms it and sends a reminder so they actually show.</p></div>
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">05</span><h3 class="rs-d">Clean handoff</h3><p>Hot buyers go straight to your team with the full conversation attached.</p></div>
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">06</span><h3 class="rs-d">Your store's voice</h3><p>Talks the way your team talks, with the details and specials you approve.</p></div>
    </div>
  </div>
</section>

<section class="rs-proof" aria-label="Results from RockstarAI clients">
  <div class="rs-wrap">
    <div class="rs-stat"><b>48%</b><span>Sales increase</span></div>
    <div class="rs-stat"><b>3.4x</b><span>More booked test drives</span></div>
    <div class="rs-stat"><b>12s</b><span>Average response</span></div>
    <div class="rs-stat"><b>90+</b><span>Businesses served</span></div>
  </div>
</section>

<section class="rs-sec rs-cream">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">How it works</span>
      <h2 class="rs-d">Live in 14 days. <span class="rs-red">Built around your store.</span></h2>
    </div>
    <div class="rs-steps">
      <div class="rs-step"><span class="rs-step__num">01</span><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#rs-i-inbox"/></svg><h3 class="rs-d">Get your free AI audit</h3><p>We look at how your store handles sales calls, texts and chats today and show you where deals slip.</p></div>
      <div class="rs-step"><span class="rs-step__num">02</span><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#rs-i-bolt"/></svg><h3 class="rs-d">We build and test it</h3><p>We connect your inventory, your process and your team, then test it with real customer questions.</p></div>
      <div class="rs-step"><span class="rs-step__num">03</span><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#rs-i-target"/></svg><h3 class="rs-d">It goes to work</h3><p>Every sales question gets answered in seconds and every ready buyer lands on your calendar.</p></div>
    </div>
  </div>
</section>

<section class="rs-sec rs-paper">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Straight answers</span>
      <h2 class="rs-d">Questions about <span class="rs-red">RockstarAI Sales.</span></h2>
    </div>
    <div class="rs-faq">
      <details><summary>Will it quote prices?</summary><p>It shares the information you approve, like listed prices and current specials. Anything that needs a manager goes to your team with full context.</p></details>
      <details><summary>Can it handle trade questions?</summary><p>Yes. It captures the year, make, model and miles so your appraiser has what they need. Trade values always come from your team.</p></details>
      <details><summary>Does it work with my CRM?</summary><p>Yes. RockstarAI plays nice with your CRM, DMS, inventory feeds and calendar. It sends conversations to your CRM. No rip and replace.</p></details>
      <details><summary>What if a customer wants a real person?</summary><p>It hands the conversation to your team instantly with the full history, so the customer never repeats themselves.</p></details>
    </div>
  </div>
</section>

<section class="rs-sec rs-cream">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Build your AI workforce</span>
      <h2 class="rs-d">Start here. <span class="rs-red">Add the rest when you're ready.</span></h2>
    </div>
    <div class="rs-grid4">
      <a class="rs-box" href="https://aifordealers.com/rockstarai-bdc"><span class="rs-box__num rs-box__num--red">BDC</span><h3 class="rs-d">RockstarAI BDC</h3><p>Works every internet inquiry in 12 seconds and follows up until they show.</p><span class="rs-more">See RockstarAI BDC</span></a>
      <a class="rs-box" href="https://aifordealers.com/rockstarai-service"><span class="rs-box__num rs-box__num--red">Service</span><h3 class="rs-d">RockstarAI Service</h3><p>Books, confirms and reminds so your service drive stays full.</p><span class="rs-more">See RockstarAI Service</span></a>
      <a class="rs-box" href="https://aifordealers.com/rockstarai-reception"><span class="rs-box__num rs-box__num--red">Reception</span><h3 class="rs-d">RockstarAI Reception</h3><p>Answers every call and routes it to the right person, day or night.</p><span class="rs-more">See RockstarAI Reception</span></a>
      <a class="rs-box" href="''' + CALC + '''"><span class="rs-box__num rs-box__num--red">Calculator</span><h3 class="rs-d">Engagement Calculator</h3><p>Buyers set their own payment, down payment and term before they walk in.</p><span class="rs-more">Try the Calculator</span></a>
    </div>
  </div>
</section>

<section class="rs-cta rs-stripes-red">
  <div class="rs-wrap">
    <span class="rs-eyebrow">Free Instant AI Audit</span>
    <h2 class="rs-d">Find out how many sales<br>conversations you're missing.</h2>
    <p>Get your free AI audit and see exactly where RockstarAI Sales would book more test drives in your store.</p>
    <div class="rs-btns">
      <a class="rs-btn rs-btn--cream rs-arrow" data-rs-cta="audit" href="''' + AUDIT + '''" target="_blank" rel="noopener">Free Instant AI Audit</a>
      <a class="rs-btn rs-btn--ink" data-rs-cta="meeting" href="''' + BOOK + '''" target="_blank" rel="noopener">Book a Meeting</a>
    </div>
  </div>
</section>
'''

def build():
    for name, label, body in [('aifordealers-home', 'Homepage', HOME), ('aifordealers-rockstarai-sales', 'RockstarAI Sales', SALES)]:
        html = HEAD.format(label=label) + body + FOOTER
        p = os.path.join(OUT, name + '.html')
        open(p, 'w', encoding='utf-8').write(html)
        print(p, len(html))

if __name__ == '__main__':
    build()
