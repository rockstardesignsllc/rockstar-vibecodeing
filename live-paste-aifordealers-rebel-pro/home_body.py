from chrome import *

HOME = '''
<header class="rs-hero">
  <div class="rs-wrap">
    <div>
      <div class="rs-stamp">Configured by car people</div>
      <h1 class="rs-d">The first<br>to answer<br><span class="rs-red">wins.</span></h1>
      <p class="rs-lead">RockstarAI answers every car shopper by text, email, phone and web chat, 24/7. It books the appointment and sends conversations to your CRM. Built around your inventory, your people and your process.</p>
      <div class="rs-btns">
        <a class="rs-btn rs-btn--red rs-arrow" data-rs-cta="audit" href="''' + AUDIT + '''" target="_blank" rel="noopener">Free Instant AI Audit</a>
        <a class="rs-btn rs-btn--line" href="''' + DEMOS + '''">Try the AI Demos</a>
      </div>
      <div class="rs-creds"><span>NADA Speaker</span><span>Digital Dealer Speaker</span><span>NPDA Speaker</span><span>Edmunds.com &amp; Cars.com Programs</span><span>Co-Founder, Rockstar Auto Conference</span></div>
    </div>
    <div class="rs-poster rs-stripes-red">
      <div class="rs-poster__bar"><span>Your Dealership</span><span>Text Message</span></div>
      <div class="rs-pcard">
        <div class="rs-pcard__top"><span>Tuesday Night</span><span>7:42 PM</span></div>
        <div class="rs-chat">
          <div class="rs-bub rs-bub--them">Hey, is the Silverado EV still available?</div>
          <div class="rs-bub rs-bub--ai">It is! Are you thinking about trading anything in?</div>
          <div class="rs-bub rs-bub--them">2021 Silverado, 76k miles</div>
          <div class="rs-bub rs-bub--ai">Got it. Want to test drive the EV tomorrow at 6?</div>
          <div class="rs-bub rs-bub--them">Yes, 6 works</div>
        </div>
        <div class="rs-pcard__foot">
          <div class="rs-big">12 SEC<small>Average response</small></div>
          <span class="rs-tag">Booked by RockstarAI</span>
        </div>
      </div>
''' + poster_foot('Text + Email + Phone') + '''    </div>
  </div>
</header>

<section class="rs-proof" aria-label="Key numbers">
  <div class="rs-wrap">
    <div class="rs-stat"><b>12s</b><span>Average response</span></div>
    <div class="rs-stat"><b>100%</b><span>Of inbound inquiries answered</span></div>
    <div class="rs-stat"><b>24/7</b><span>Calls, texts and chats covered</span></div>
    <div class="rs-stat"><b>0</b><span>Shoppers left waiting overnight</span></div>
  </div>
</section>

<section class="rs-sec rs-paper" id="ai-products">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Put AI where your dealership needs help first</span>
      <h2 class="rs-d">Four tools. <span class="rs-red">One workforce.</span></h2>
    </div>
    <div class="rs-grid4">
      <a class="rs-box" href="https://aifordealers.com/rockstarai-sales"><span class="rs-box__num rs-box__num--red">Sales</span><h3 class="rs-d">RockstarAI Sales</h3><p>Answers vehicle, trade and payment questions, then books the test drive.</p><span class="rs-more">Explore Sales</span></a>
      <a class="rs-box" href="https://aifordealers.com/rockstarai-bdc"><span class="rs-box__num rs-box__num--red">BDC</span><h3 class="rs-d">RockstarAI BDC</h3><p>Answers every internet inquiry in seconds and follows up until the shopper books.</p><span class="rs-more">Explore BDC</span></a>
      <a class="rs-box" href="https://aifordealers.com/rockstarai-service"><span class="rs-box__num rs-box__num--red">Service</span><h3 class="rs-d">RockstarAI Service</h3><p>Books, confirms and reminds service customers so your bays stay full.</p><span class="rs-more">Explore Service</span></a>
      <a class="rs-box" href="https://aifordealers.com/rockstarai-reception"><span class="rs-box__num rs-box__num--red">Reception</span><h3 class="rs-d">RockstarAI Reception</h3><p>Answers every inbound call, handles common questions and routes callers to the right department.</p><span class="rs-more">Explore Reception</span></a>
    </div>
  </div>
</section>

<section class="rs-sol rs-cream" id="built-around">
  <div class="rs-wrap">
    <div class="rs-copy">
      <span class="rs-eyebrow">Built around your dealership</span>
      <h2 class="rs-d">Your inventory.<br>Your process.<br><span class="rs-red">Your team.</span></h2>
      <p>Your store has its own hours, appointment rules, vehicle information and way of serving customers. We build RockstarAI around those details.</p>
      <p>Your audit shows what to automate and which conversations your team should keep. We confirm the connections and handoff rules before launch. Your salespeople keep every conversation that needs judgment, negotiation and a personal relationship.</p>
      <div class="rs-btns">
        <a class="rs-btn rs-btn--red rs-arrow" data-rs-cta="audit" href="''' + AUDIT + '''" target="_blank" rel="noopener">Free Instant AI Audit</a>
      </div>
    </div>
    <div class="rs-poster rs-stripes-ink">
      <div class="rs-poster__bar"><span>Setup</span><span>Built for your store</span></div>
      <div class="rs-pcard">
        <div class="rs-pcard__top"><span>Your configuration</span><span>Before launch</span></div>
        <ul class="rs-metric-list">
          <li><span>Inventory feed</span><b class="rs-hi">Connected</b></li>
          <li><span>Hours and appointment rules</span><b class="rs-hi">Yours</b></li>
          <li><span>Approved answers and specials</span><b class="rs-hi">Yours</b></li>
          <li><span>Handoff rules to your team</span><b class="rs-hi">Confirmed</b></li>
          <li><span>Conversations sent to your CRM</span><b class="rs-hi">Full thread</b></li>
        </ul>
      </div>
''' + poster_foot('Configured by car people') + '''    </div>
  </div>
</section>

<section class="rs-sol rs-sol--flip rs-paper" id="see-it-work">
  <div class="rs-wrap">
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
          <div class="rs-big">24/7<small>No rep needed</small></div>
          <span class="rs-tag">Test drive booked</span>
        </div>
      </div>
''' + poster_foot('Illustrative conversation') + '''    </div>
    <div class="rs-copy">
      <span class="rs-eyebrow">Watch it work</span>
      <h2 class="rs-d">Watch a shopper <span class="rs-red">book itself.</span></h2>
      <p>Every message in that conversation was handled by AI. No rep touched it. That's a booked test drive while your team worked the floor.</p>
      <ul class="rs-checks">
        <li><strong>Answers in seconds.</strong> The shopper never waits long enough to text your competitor.</li>
        <li><strong>Handles the real questions.</strong> Trade, pricing, availability, timing. Answered in your store's voice.</li>
        <li><strong>Books the appointment.</strong> Name, email, day and time captured. Confirmation sent.</li>
      </ul>
      <div class="rs-btns">
        <a class="rs-btn rs-btn--red rs-arrow" data-rs-cta="meeting" href="''' + BOOK + '''" target="_blank" rel="noopener">Book a Meeting</a>
        <a class="rs-btn rs-btn--line" href="''' + DEMOS + '''#choose-demo">Try the Demos</a>
      </div>
      <p class="rs-fine">Illustrative conversation. Actual responses and appointment availability depend on your dealership's configuration.</p>
    </div>
  </div>
</section>

<section class="rs-sec rs-dark rs-stripes-ink" id="the-clock">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">From first message to booked</span>
      <h2 class="rs-d">A shopper reaches out. <span class="rs-red">The clock starts.</span></h2>
      <p>Same shopper. Same Tuesday night. Two stores. The only difference is who answered first.</p>
    </div>
    <div class="rs-vs">
      <div class="rs-vs__col rs-vs__col--win">
        <div class="rs-vs__top"><h3 class="rs-d">Your store with RockstarAI</h3><span class="rs-badge rs-badge--red">Appointment booked</span></div>
        <div class="rs-vs__result">Booked in 9 minutes</div>
        <ol class="rs-clock">
          <li><b>7:42pm</b><div><strong>Shopper texts in</strong>"Hey, is the Silverado EV still available?"</div></li>
          <li><b>7:42pm</b><div><strong>Answered in 12 seconds</strong>AI confirms it's in stock and asks about the trade.</div></li>
          <li><b>7:46pm</b><div><strong>Trade captured</strong>2021 Silverado, 76k miles. Logged before anyone picks up a phone.</div></li>
          <li><b>7:51pm</b><div><strong>Test drive booked</strong>Tomorrow at 6. Confirmation sent. On the calendar.</div></li>
        </ol>
        <p class="rs-vs__note">Your team was on the floor the whole time.</p>
      </div>
      <div class="rs-vs__col rs-vs__col--lose">
        <div class="rs-vs__top"><h3 class="rs-d">The store down the street</h3><span class="rs-badge rs-badge--gray">Delayed response</span></div>
        <div class="rs-vs__result">15 hours, no appointment</div>
        <ol class="rs-clock">
          <li><b>7:42pm</b><div><strong>Same shopper texts in</strong>Word for word, the same question.</div></li>
          <li><b>7:42pm</b><div><strong>Auto reply fires</strong>"Thanks! Someone will reach out shortly." Nobody does.</div></li>
          <li><b>Overnight</b><div><strong>13 hours of silence</strong>He's shopping three other listings while the store sleeps.</div></li>
          <li><b>10:58am</b><div><strong>Rep finally calls</strong>Straight to voicemail. He already drove one somewhere else.</div></li>
        </ol>
        <p class="rs-vs__note">Nobody on that team did anything wrong. They were just busy.</p>
      </div>
    </div>
    <p class="rs-punch">That deal was not lost on price, product, or people.<br><span class="rs-red">It was lost on fifteen hours.</span></p>
    <div class="rs-btns rs-center-btns">
      <a class="rs-btn rs-btn--red rs-arrow" data-rs-cta="audit" href="''' + AUDIT + '''" target="_blank" rel="noopener">Free Instant AI Audit</a>
      <a class="rs-btn rs-btn--ghost" href="#see-it-work">Watch It Work</a>
    </div>
  </div>
</section>

<section class="rs-sec rs-cream">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Product capabilities</span>
      <h2 class="rs-d">Voice. Text. Web. <span class="rs-red">All in one workforce.</span></h2>
      <p>Built around your inventory, your process, and how your store actually operates.</p>
    </div>
    <div class="rs-steps">
      <div class="rs-step"><span class="rs-step__num">Voice</span><h3 class="rs-d">Every call answered</h3><p>Handles inbound and outbound calls. Routes, qualifies and books while your team focuses on closing.</p></div>
      <div class="rs-step"><span class="rs-step__num">Text</span><h3 class="rs-d">Replies in seconds</h3><p>Keeps buyers moving. SMS conversations that turn into booked appointments while reps are still typing.</p></div>
      <div class="rs-step"><span class="rs-step__num">Web</span><h3 class="rs-d">Catches every visitor</h3><p>Greets every visitor, finds out what they want, and hands ready buyers to your team in real time.</p></div>
    </div>
  </div>
</section>

<section class="rs-sol rs-paper" id="calculator">
  <div class="rs-wrap">
    <div class="rs-copy">
      <span class="rs-eyebrow">Customer Engagement Calculator</span>
      <h2 class="rs-d">Let your customer <span class="rs-red">work their own deal.</span></h2>
      <p>When buyers control the payment, down payment and term themselves, price resistance drops and your team works from agreement instead of argument. Embed it anywhere. It closes before the visit.</p>
      <div class="rs-btns">
        <a class="rs-btn rs-btn--red rs-arrow" href="''' + CALC + '''">See the Calculator</a>
        <a class="rs-btn rs-btn--line" data-rs-cta="meeting" href="''' + BOOK + '''" target="_blank" rel="noopener">Book a Meeting</a>
      </div>
    </div>
    <div class="rs-poster rs-stripes-ink">
      <div class="rs-poster__bar"><span>Customer Engagement Calculator</span><span>$42,500 vehicle</span></div>
      <div class="rs-pcard">
        <div class="rs-pcard__top"><span>Buyer builds the payment</span><span>Example</span></div>
        <div class="rs-calc">
          <div><small>Down Payment</small><b>$5,000</b></div>
          <div><small>Term</small><b>72 months</b></div>
          <div class="rs-pay"><small>Est. Monthly Payment</small><b>$618<span style="font-size:20px">/mo</span></b></div>
        </div>
      </div>
''' + poster_foot('Example quote') + '''    </div>
  </div>
</section>

<section class="rs-sec rs-cream">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Plays nice with your stack</span>
      <h2 class="rs-d">Keep the systems <span class="rs-red">you already run.</span></h2>
    </div>
    <div class="rs-chips"><span>Your CRM</span><span>Your DMS</span><span>Inventory Feeds</span><span>Google Calendar</span><span>SMS &amp; Voice</span><span>Web Chat Widget</span><span>Zapier / Webhooks</span><span>Facebook Inquiries</span></div>
  </div>
</section>

<section class="rs-sec rs-dark">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Why most dealership AI fails</span>
      <h2 class="rs-d">If your AI is guessing, <span class="rs-red">it's costing you deals.</span></h2>
      <p>Generic AI sounds polished in demos. Then a real customer asks a real dealership question and the cracks show fast.</p>
    </div>
    <div class="rs-steps">
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">01</span><h3 class="rs-d">Vague answers</h3><p>Customers ask specific questions. Generic AI gives generic replies. You lose the deal before it starts.</p></div>
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">02</span><h3 class="rs-d">Missed opportunities</h3><p>Slow response kills momentum. By the time your team circles back, the buyer already bought somewhere else.</p></div>
      <div class="rs-box"><span class="rs-box__num rs-box__num--red">03</span><h3 class="rs-d">Disconnected channels</h3><p>Calls, texts and web chat feel broken when the system is not built around how your store actually operates.</p></div>
    </div>
  </div>
</section>

<section class="rs-sec rs-paper">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Compare dealership AI</span>
      <h2 class="rs-d">Compare the workflows <span class="rs-red">that matter.</span></h2>
      <p>We built comparison pages so you can put RockstarAI next to the alternatives and check products, workflows and setup costs side by side before you decide.</p>
    </div>
    <div class="rs-tiles">
      <a class="rs-tile" href="https://aifordealers.com/rockstarai-vs-impel"><strong>RockstarAI vs Impel</strong><span>Compare response speed, follow-up and phone coverage. Confirm which Impel products handle your inbound sales calls.</span></a>
      <a class="rs-tile" href="https://aifordealers.com/rockstarai-vs-numa"><strong>RockstarAI vs Numa</strong><span>Compare sales call handling, inventory answers, trade details, appointment booking and staff handoff.</span></a>
      <a class="rs-tile" href="https://aifordealers.com/rockstarai-vs-stella"><strong>RockstarAI vs STELLA</strong><span>Compare inbound calls, outbound follow-up, text conversations and appointments across the STELLA modules in your proposal.</span></a>
    </div>
    <div class="rs-btns" style="margin-top:40px">
      <a class="rs-btn rs-btn--line rs-arrow" href="https://aifordealers.com/automotive-ai-comparison-page">See All Comparisons</a>
    </div>
  </div>
</section>

<section class="rs-sec rs-quotes rs-stripes-ink">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">The receipts</span>
      <h2 class="rs-d">Real stores. <span class="rs-red">Real numbers.</span></h2>
    </div>
    <div class="rs-quotes__grid">
      <div class="rs-qbig rs-stripes-red">
        <div>
          <div class="rs-stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
          <blockquote>&ldquo;We're up 48% over Q1 over last year. We've broken our record 12 times in 12 months.&rdquo;</blockquote>
        </div>
        <div class="rs-who"><div><b>Ricky Thomas</b><small>Dealer Principal, Wildcat Used Cars, KY</small></div></div>
      </div>
      <div class="rs-qstack">
        <div class="rs-qcard">
          <div class="rs-qstat">3 Years<small>With Rockstar</small></div>
          <p>&ldquo;We started small and I can say I wish we had jumped both feet in even sooner! Rockstar has completely transformed the way we handle customer communications!&rdquo;</p>
          <div class="rs-who"><div><b>Mike Phillips</b><small>Leadership Team, McCloskey Motors, CO</small></div></div>
        </div>
        <div class="rs-qcard">
          <div class="rs-qstat">Countless<small>Hours Saved</small></div>
          <p>&ldquo;This has truly been a life saver! It has saved so much time and money with our automated answering service and scheduling.&rdquo;</p>
          <div class="rs-who"><div><b>Justin McGarvey</b><small>Owner/Operator, IOM Plumbing, TN</small></div></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="rs-sec rs-paper rs-founder">
  <div class="rs-wrap">
    <img class="rs-founder__img" src="https://assets.rockstarinfo.com/img/rockstarinfo/mat-koenig-founder.jpg" alt="Mat Koenig, Founder of RockstarAI" width="559" height="1000" loading="lazy" decoding="async" style="height:auto">
    <div>
      <span class="rs-eyebrow">Configured by car people</span>
      <h2 class="rs-d">Built by a sales guy,<br>not a <span class="rs-red">software company.</span></h2>
      <p>Mat Koenig founded Rockstar Designs after 30 years of training sales teams, launching early digital programs at Edmunds.com and Cars.com and speaking on the biggest stages in the dealer world. Everything we build comes back to one idea: communicate better and you'll sell more.</p>
      <div class="rs-tags"><span>NADA Speaker</span><span>Digital Dealer Speaker</span><span>NPDA Speaker</span><span>Edmunds.com</span><span>Cars.com</span><span>Rockstar Auto Conference</span></div>
      <div class="rs-btns">
        <a class="rs-btn rs-btn--line" href="https://aifordealers.com/about">About RockstarAI</a>
        <a class="rs-btn rs-btn--red" data-rs-cta="meeting" href="''' + BOOK + '''" target="_blank" rel="noopener">Book a Meeting</a>
      </div>
    </div>
  </div>
</section>

<section class="rs-sec rs-dark rs-mid">
  <div class="rs-wrap">
    <span class="rs-eyebrow">Always on</span>
    <div class="rs-mega">24/7</div>
    <p class="rs-mega-line">Your dealership stays responsive even when your team is not.</p>
    <blockquote class="rs-megaq"><p>&ldquo;It is like having our best salesperson working around the clock.&rdquo;</p><cite>RockstarAI partner feedback</cite></blockquote>
  </div>
</section>

<section class="rs-sec rs-cream">
  <div class="rs-wrap">
    <div class="rs-sec-head rs-sec-head--center">
      <span class="rs-eyebrow">Trust and compliance</span>
      <h2 class="rs-d">Cutting Edge <span class="rs-red">Opt-Out Awareness.</span></h2>
    </div>
    <div class="rs-grid4">
      <div class="rs-box"><h3 class="rs-d">TCPA aware messaging</h3><p>Calling and texting built around consent based outreach and compliant contact practices.</p></div>
      <div class="rs-box"><h3 class="rs-d">Built in opt out</h3><p>Every SMS conversation honors STOP instantly and automatically. No exceptions, no gray areas.</p></div>
      <div class="rs-box"><h3 class="rs-d">Your data stays yours</h3><p>Your customers, conversations and customer data belong to your dealership. We don't resell it, mine it, or hold it hostage.</p></div>
      <div class="rs-box"><h3 class="rs-d">A2P 10DLC registered</h3><p>Messaging runs on properly registered business channels so your texts actually get delivered.</p></div>
    </div>
  </div>
</section>

<section class="rs-sec rs-paper">
  <div class="rs-wrap">
    <div class="rs-sec-head">
      <span class="rs-eyebrow">Straight answers</span>
      <h2 class="rs-d">Questions dealers <span class="rs-red">actually ask.</span></h2>
    </div>
    <div class="rs-faq">
      <details><summary>How fast can my dealership go live?</summary><p>Most stores launch within days, not months. We build your AI workforce around your inventory feed, your process and your team, then test it with real dealership questions before it ever talks to a customer.</p></details>
      <details><summary>What does RockstarAI cost?</summary><p>Custom pricing, built around your store. You only pay for the AI agents you actually need: voice, SMS, web chat, or all three. No bundles, no bloat. Book a discovery call and we'll price your exact setup.</p></details>
      <details><summary>Does this replace my BDC or help it?</summary><p>Your call. Some stores use RockstarAI to cover nights, weekends and overflow so the BDC focuses on hot buyers. Others replace outsourced BDC spend entirely. Either way, every inquiry gets answered in seconds instead of hours.</p></details>
      <details><summary>What happens when the AI doesn't know the answer?</summary><p>It hands off to your team with full context, so the customer never repeats themselves. Because it's built on your actual inventory and process, "I don't know" happens a lot less than it does with template bots.</p></details>
      <details><summary>Do I own my customer data?</summary><p>Yes. Your customers, conversations and customer data are your dealership's data. Full stop.</p></details>
      <details><summary>Does RockstarAI work for powersports dealerships?</summary><p>Yes. Motorcycle, ATV, UTV, RV and marine. We speak units, seasonality and fun, not just sedans. Most big AI platforms don't even have powersports on their roadmap. See <a href="https://aiforpowersports.com">aiforpowersports.com</a>.</p></details>
      <details><summary>What is the Customer Engagement Calculator?</summary><p>A payment tool you embed in your site, send by text follow-up, or link from any landing page. Buyers set their own down payment, loan term and credit tier, and see a monthly payment they built themselves. When they walk in, the price conversation is already over. <a href="''' + CALC + '''">See it here.</a></p></details>
    </div>
  </div>
</section>

<section class="rs-cta rs-stripes-red">
  <div class="rs-wrap">
    <span class="rs-eyebrow">Before you buy any AI</span>
    <h2 class="rs-d">See where slow<br>is costing you.</h2>
    <p>Other vendors want to sell you a demo. We'll show you exactly where AI pays off in your store: appointments, follow up, payroll. Free, before you spend a dollar with anyone. Including us.</p>
    <div class="rs-btns">
      <a class="rs-btn rs-btn--cream rs-arrow" data-rs-cta="audit" href="''' + AUDIT + '''" target="_blank" rel="noopener">Free Instant AI Audit</a>
      <a class="rs-btn rs-btn--ink" href="''' + DEMOS + '''">Try the Demos First</a>
    </div>
  </div>
</section>
'''
