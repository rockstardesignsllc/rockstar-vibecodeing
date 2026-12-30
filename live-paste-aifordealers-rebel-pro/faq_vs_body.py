from parts import *
from info_body import qlist

FAQ = single_hero(
  'Common Questions',
  'RockstarAI <span class="rs-red">FAQ.</span>',
  'Answers to the questions dealers ask most before the AI audit call. If yours isn\'t here, the audit is the fastest way to get a direct answer for your store.',
  [audit_btn(), link_btn(DEMOS, 'Try the AI Demos')]
) + faq('Questions dealers ask <span class="rs-red">before the audit.</span>', [
  ('What does RockstarAI actually do?', 'RockstarAI is an OpenAI-powered AI workforce configured for your dealership. It handles three jobs: AI Sales (shopper conversations and appointment booking via text and web chat), AI BDC (internet inquiry follow-up), and AI Receptionist (live inbound phone calls). Each product is configured with your inventory, staff, hours, and approved responses before launch.'),
  ('How is RockstarAI different from a chatbot?', 'A chatbot answers questions from a fixed script. RockstarAI uses OpenAI to have real conversations. It understands what a customer is asking, responds with accurate information about your inventory and store, and adapts based on what the customer says next. It handles follow-up sequences, appointment booking, and after-hours phone calls without a human in the loop.'),
  ('Does RockstarAI answer phone calls live?', 'Yes. AI Receptionist answers inbound calls to your dealership\'s AI phone number in real time, days, nights, and weekends. It handles questions about inventory, hours, directions, pricing, and financing basics. It books appointments directly. It transfers to a human when appropriate. You define what that threshold is.'),
  ('How fast does it respond to internet inquiries?', 'AI BDC fires a personalized response within seconds of a new inquiry arriving, not minutes. The first response is customized to the specific vehicle the customer asked about and the source they came from. Follow-up sequences continue automatically until the customer responds, books an appointment, or opts out.'),
  ('How long does it take to get up and running?', 'Most dealerships are live within 5&ndash;10 business days of completing onboarding. During that time, we configure your AI with your inventory data, staff information, hours, and process rules. Your team reviews and approves everything before the AI handles its first real conversation. Nothing goes live without your sign-off.'),
  ('Do you work with powersports dealers?', 'Yes. RockstarAI works with motorcycle, ATV, UTV, side-by-side, RV, and marine dealers, not just car dealers. If your inventory isn\'t traditional automotive, the AI is configured around your specific product lines and customer questions.'),
  ('What CRMs and inquiry sources do you integrate with?', 'We connect with major automotive CRMs and inquiry providers. The exact integrations available for your store are confirmed during the audit and outlined in your proposal. Setup fees for integrations are itemized separately so you can see exactly what you\'re paying for.'),
  ('What happens when the AI doesn\'t know the answer?', 'The AI is configured to acknowledge when a question is outside its scope and hand off to your team. It doesn\'t guess or fabricate information. You define what the AI does in edge cases, including which questions always route to a human and how handoff is communicated to the customer.'),
  ('How much does it cost?', 'Pricing depends on which products you implement (AI Sales, AI BDC, AI Receptionist) and what integrations your store requires. Every proposal is itemized (setup, monthly fee, and usage) so you know exactly what you\'re paying for before you start. Every plan is month to month with no contract. Start with the free AI audit to get a scoped proposal for your store.'),
  ('Is there a contract?', 'No. RockstarAI is month to month with no long-term contract. It has to earn its keep every month, and if it doesn\'t, you cancel. No lock-in, no early termination fee.'),
  ('Can I try it before I buy?', 'Yes. You can call our AI phone demo at 866-521-3366, text the demo number, or submit a test inquiry at <a href="' + DEMOS + '">aifordealers.com/choose-your-ai-demo</a>. During the free audit, we also walk you through a live demo configured for your store\'s inventory and process before you make any commitment.'),
], bg='rs-cream', eyebrow='Straight answers') + cta(
  'Still have questions?',
  'The audit answers them<br>for your specific store.',
  'Book a free AI audit. We review how your store handles inquiries and phone coverage, show you a demo built for your inventory, and provide an itemized proposal. No obligation.',
  [audit_btn('rs-btn rs-btn--cream rs-arrow'), link_btn(DEMOS, 'Try the AI Demos', 'rs-btn rs-btn--ink')]
)

def crumbs(name):
    return ('      <nav class="rs-crumbs" aria-label="Breadcrumb"><a href="https://aifordealers.com/">Home</a><span>/</span><a href="' + COMPARE + '">Compare AI</a><span>/</span><span>' + name + '</span></nav>\n')

def vs_page(key, name, sub, source_url, source_label, about_them_h, about_them, about_us, verify, test_h, test_p, tests, third_btn):
    hero = single_hero(
        'RockstarAI vs ' + name + ' &middot; Dealership AI Comparison',
        'RockstarAI vs ' + name + '<br><span class="rs-red">for car dealerships.</span>',
        sub + ' This page is published by Rockstar Designs LLC. Information about ' + name + ' is sourced from public materials at <a href="' + source_url + '" target="_blank" rel="noopener">' + source_label + '</a>.',
        [audit_btn(), third_btn],
        extra=crumbs('RockstarAI vs ' + name))
    about = section('rs-paper',
        '    <div class="rs-grid2 rs-about2">\n'
        '      <div class="rs-box"><span class="rs-box__num rs-box__num--red">About ' + name + '</span><h3 class="rs-d">' + about_them_h + '</h3>' + ''.join('<p>' + p + '</p>' for p in about_them) + '</div>\n'
        '      <div class="rs-box rs-box--us"><span class="rs-box__num rs-box__num--red">About RockstarAI</span><h3 class="rs-d">What RockstarAI offers.</h3>' + ''.join('<p>' + p + '</p>' for p in about_us) + '</div>\n'
        '    </div>\n')
    ver = section('rs-cream',
        head_block('What to verify', 'Compare these details <span class="rs-red">before you decide.</span>', 'Request this information in writing from any vendor before signing a contract.') +
        boxes([(('0' + str(i + 1)), h, p) for i, (h, p) in enumerate(verify)]))
    tst = section('rs-dark',
        head_block('How to test', test_h, test_p) +
        steps3(tests))
    end = cta('Start the comparison', 'Get RockstarAI<br>on your shortlist.',
        'Book a free AI audit. We review how your store handles inquiries and phone coverage, identify where RockstarAI fits, and provide an itemized proposal. No guesswork.',
        [audit_btn('rs-btn rs-btn--cream rs-arrow'), link_btn(DEMOS, 'Try the AI Demos', 'rs-btn rs-btn--ink')])
    return hero + about + ver + tst + end

IMPEL = vs_page('impel', 'Impel',
  'Both companies serve automotive dealerships. The products are different in scope, configuration, and channel coverage. Review the details before your proposal meeting.',
  'https://impel.ai', 'impel.ai', 'What Impel offers.',
  ['Impel is an automotive AI platform focused on customer lifecycle engagement. Their product suite includes AI-powered communications for vehicle sales, service, and trade-in. Impel works with franchise and independent dealers and integrates with several major CRMs and inventory systems.',
   'Impel\'s platform includes tools for personalized outreach, automated follow-up, and vehicle merchandising. Their products cover the pre-purchase, purchase, and post-purchase stages. Review their current product pages to confirm which modules are included in any proposal you receive.'],
  ['RockstarAI is an OpenAI-powered AI workforce from Rockstar Designs LLC. It is configured around your dealership\'s inventory, people, and process, not built from a generic template.',
   'The three products (AI Sales, AI BDC, and AI Receptionist) cover inquiry response, inbound phone calls, outbound follow-up, appointment booking, and text conversations. Each workflow is confirmed and tested with your team before launch. RockstarAI also serves powersports: motorcycle, ATV, UTV, RV, and marine.'],
  [('Phone call coverage', 'Confirm whether the proposed product answers inbound sales calls, after-hours calls, and overflow. Verify whether this is a live AI voice agent or a routing/recording tool.'),
   ('Inquiry response workflow', 'Identify which inquiry sources are connected, how fast the first response fires, and what the AI does if the customer doesn\'t reply to the first message.'),
   ('Appointment booking', 'Confirm whether the AI books appointments directly into your calendar or simply collects customer information and routes it to your team. Test it with a real request.'),
   ('Contract and pricing', 'Request itemized costs: setup, monthly platform fee, usage charges, and integration costs. Ask for the full contract term and cancellation policy in writing.'),
   ('CRM and DMS integration', 'Confirm which CRMs and DMSs are supported, what data flows between systems, and which integrations are included in the base price versus billed separately.'),
   ('Onboarding and support', 'Ask how long onboarding takes, what your dealership is responsible for providing, and what the response time is for support issues after launch.')],
  'Run the same test <span class="rs-red">on both.</span>',
  'Before you sign anything, send the same inquiry to both systems and call both phone numbers with the same question. Measure the response.',
  [('Submit a real inquiry', 'Use your name and a real phone number. Ask about a specific vehicle in stock. Note how fast you hear back and whether the answer is accurate.'),
   ('Call after hours', 'Call both stores at 8pm on a weeknight. Note whether the AI answers, what it says, and whether it books an appointment or just takes a message.'),
   ('Don\'t reply for 48 hours', 'After your initial contact, go silent. Watch how each system follows up. Count the messages, note the timing, and evaluate whether the tone matches your dealership.')],
  link_btn(DEMOS, 'Try the AI Demos'))

NUMA = vs_page('numa', 'Numa',
  'Both companies offer AI for dealership communication. The products differ in scope, call handling, and configuration. Review what each actually does before your proposal meeting.',
  'https://numa.com', 'numa.com', 'What Numa offers.',
  ['Numa is an AI platform built for automotive retail. Their product focuses on business texting, missed call handling, and customer communication across the dealership. Numa integrates with CRMs and works with both sales and service departments.',
   'Numa\'s tools include AI-powered text responses, appointment reminders, and call management. Some Numa features include trade valuation-related workflows. Confirm which Numa modules are included in your specific proposal, as product availability can vary by tier and market.'],
  ['RockstarAI is an OpenAI-powered AI workforce from Rockstar Designs LLC. It is configured around your dealership\'s specific inventory, staff, hours, and process.',
   'AI Sales handles shopper questions and appointment booking. AI BDC manages internet inquiry follow-up. AI Receptionist covers inbound phone calls. Each workflow is tested with your dealership before launch. RockstarAI does not include trade valuation. That remains a separate tool decision for your store.'],
  [('Missed call handling', 'Confirm whether the AI answers missed calls in real time or only sends a follow-up text afterward. Test it with a live call to your proposed number.'),
   ('Sales call capability', 'Ask specifically whether the AI handles inbound sales calls live, or whether the phone product is limited to service and missed-call follow-up text responses.'),
   ('Inquiry source connections', 'Identify which inquiry providers connect to the platform and how quickly the AI responds to a new internet inquiry after it arrives.'),
   ('Appointment booking', 'Confirm whether the AI books appointments directly into your scheduling system or routes to a human. Ask what calendar integrations are supported.'),
   ('Total cost of ownership', 'Request the itemized proposal: setup, monthly fees, usage charges, integration costs, and what happens to pricing after the initial contract term.'),
   ('Powersports support', 'If you operate a powersports or RV dealership, confirm whether the platform is configured for non-automotive inventory types or automotive-only.')],
  'Make the comparison <span class="rs-red">specific.</span>',
  'Run the same test with both vendors using your actual inquiries and phone number. The result tells you more than any demo presentation.',
  [('Submit an internet inquiry', 'Use a real phone number. Ask about a specific vehicle. Note how fast you get a response and whether it answers your actual question.'),
   ('Call after hours', 'Call both systems at 8pm. Determine whether the AI answers live or whether it fires a text callback. Ask a real sales question and note the response.'),
   ('Evaluate the follow-up', 'After your test inquiry, go silent for 48 hours. Watch how each system follows up. Evaluate timing, message quality, and whether it sounds like your store.')],
  link_btn('tel:8665213366', 'Call the AI Demo'))

STELLA = vs_page('stella', 'STELLA',
  'Both offer AI for dealership phone and communication workflows. The platforms differ in how they handle inbound calls, outbound follow-up, and dealership-specific configuration. Compare the scope before choosing.',
  'https://stellaautomotive.com', 'stellaautomotive.com', 'What STELLA offers.',
  ['STELLA Automotive AI is built specifically for car dealerships with a focus on voice AI for inbound calls. Their platform uses conversational AI to handle dealership phone calls, route customers, answer common questions, and support both sales and service departments.',
   'STELLA\'s products are designed around the inbound call experience. Depending on your proposal, their tools may also include outbound follow-up and texting workflows. Review your specific STELLA proposal to confirm which modules and channels are included.'],
  ['RockstarAI is an OpenAI-powered AI workforce from Rockstar Designs LLC, configured around your dealership\'s inventory, staff, hours, and process, not built from a fixed template.',
   'AI Sales handles shopper conversations and appointment booking. AI BDC manages internet inquiry follow-up. AI Receptionist covers inbound calls and routing. Each workflow is confirmed and tested before launch. RockstarAI also serves powersports dealers: motorcycle, ATV, UTV, RV, and marine.'],
  [('Live call handling vs routing', 'Ask whether the AI handles the full conversation or routes the caller to a department. Test it live with a sales question that requires a specific answer.'),
   ('After-hours coverage', 'Call both phone numbers at 8pm on a weeknight with a real question. Note whether the AI answers, what it can do, and whether it books an appointment.'),
   ('Outbound follow-up', 'Confirm whether the platform initiates outbound texts or calls to internet inquiries and how quickly it does so after a new inquiry arrives.'),
   ('Text and web chat channels', 'Verify whether SMS and web chat are included in the proposed package or require a separate module and additional cost.'),
   ('Dealership-specific configuration', 'Ask how the platform is configured for your store\'s inventory, hours, staff names, and approved responses. Confirm what happens when your information changes.'),
   ('Contract and cancellation', 'Request the full contract length, cancellation terms, and what happens to your data and phone number if you leave the platform.')],
  'Make the comparison <span class="rs-red">specific.</span>',
  'Run the same call and inquiry test on both systems before you sign anything. Real results from your actual phone number and inquiries tell you more than any demo.',
  [('Call during business hours', 'Ask about a specific vehicle in stock. Ask about pricing. Note whether the AI has your actual inventory information or gives a generic response.'),
   ('Call after hours', 'Call both systems after 8pm. Note what the AI can do, whether it books appointments, and how the conversation ends for the customer.'),
   ('Submit an internet inquiry', 'Use a real number and ask about a vehicle. Note the first response time, response quality, and whether the follow-up sequence sounds like your store.')],
  link_btn(DEMOS, 'Try the AI Demos'))
