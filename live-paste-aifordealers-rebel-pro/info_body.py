from parts import *

def qlist(items, cols2=True):
    s = '    <ol class="rs-qlist' + (' rs-qlist--2' if cols2 else '') + '">\n'
    for i, q in enumerate(items):
        n = ('0' + str(i + 1)) if i < 9 else str(i + 1)
        s += '      <li><b>' + n + '</b><span>' + q + '</span></li>\n'
    return s + '    </ol>\n'

def metrics(eyebrow, h2, items, bg):
    s = '      <div class="rs-box rs-metric"><span class="rs-box__num rs-box__num--red">' + eyebrow + '</span><h3 class="rs-d">' + h2 + '</h3><p>' + items[0] + '</p><ul class="rs-checks">' + ''.join('<li>' + i + '</li>' for i in items[1:]) + '</ul></div>\n'
    return s

# ---------------- PRICING ----------------
PRICING = single_hero(
  'Pricing',
  'Month to month.<br>No contracts.<br><span class="rs-red">No guesswork.</span>',
  'RockstarAI pricing is based on what your store actually needs: which products, which channels, and which integrations. Every plan is month to month with no long-term contract. Start with the free AI audit to get a scoped proposal built for your dealership.',
  [audit_btn(), link_btn(DEMOS, 'Try the AI Demos')]
) + section('rs-paper',
  head_block('What every proposal includes', 'What\'s in every <span class="rs-red">RockstarAI proposal.</span>', 'No line items hidden in an appendix. Every proposal includes each of these, broken out by product.') +
  boxes([('01', 'Setup and configuration', 'One-time cost for configuring the AI with your inventory, staff, hours, and process rules. Includes the review and approval session before anything goes live.'),
         ('02', 'Monthly platform fee', 'The recurring cost per product (AI Sales, AI BDC, AI Receptionist) per month. This covers the AI platform, your dedicated phone number (where applicable), and standard support.'),
         ('03', 'Usage and volume', 'Some products include a usage component based on call minutes, message volume, or active conversations. Usage rates are itemized in the proposal, not buried in terms.'),
         ('04', 'Integration costs', 'CRM connections, DMS integrations, and inquiry source connectors are priced separately and itemized. You\'ll see exactly what each integration costs before you sign.'),
         ('05', 'Onboarding support', 'Included in setup: the onboarding session, inventory sync, workflow approval, and launch check. Ongoing configuration changes after launch are handled through standard support.'),
         ('06', 'No contracts. Month to month.', 'RockstarAI is month to month with no long-term contract. If it stops earning its keep, you cancel. We would rather earn your business every month than lock you into it.')])
) + section('rs-cream',
  head_block('What affects your scope', 'What changes the price <span class="rs-red">for your store.</span>', 'These are the variables that affect your specific proposal. The audit review confirms each one before we scope your package.') +
  boxes([('01', 'Which products you need', 'AI Sales, AI BDC, and AI Receptionist are priced individually. Some stores need all three. Some start with one. The audit helps identify where to start based on where you\'re currently losing the most opportunities.'),
         ('02', 'Your inquiry volume', 'Higher inquiry volume affects usage-based components. We review your current monthly inquiry count during the audit so usage estimates in your proposal are accurate, not generic averages.'),
         ('03', 'Your call volume', 'AI Receptionist pricing includes a call minute estimate based on your inbound call volume. Reviewing your current phone traffic during the audit means the estimate in your proposal reflects your actual store, not a placeholder.'),
         ('04', 'CRM and integration requirements', 'Some CRMs connect via standard integration with no additional cost. Others require custom connections that are scoped and priced separately. Your proposal lists every integration and its associated cost.'),
         ('05', 'Your dealership type', 'Automotive, powersports, RV, and marine dealerships are all supported. The configuration complexity differs by inventory type, which affects setup time and cost for more specialized product lines.'),
         ('06', 'Number of locations', 'Multi-location dealerships are scoped differently than single-store operations. Each location\'s inventory, staff, and hours are configured independently. Multi-location pricing is available and outlined in your proposal.')])
) + section('rs-dark',
  head_block('Ask every vendor this', 'Questions to ask before you sign <span class="rs-red">any AI contract.</span>') +
  qlist(['Is the setup fee one-time or recurring? What does it include?',
         'Are there usage charges on top of the monthly fee?',
         'Which integrations are included and which cost extra?',
         'What is the full contract length and cancellation policy?',
         'What happens to my data and phone number if I cancel?',
         'Does pricing change after the initial term? If so, by how much?',
         'Are there per-seat or per-user fees in addition to the platform fee?',
         'What support is included and what is billed separately?',
         'Is onboarding billed separately from setup?',
         'Are configuration changes after launch included or billed as professional services?',
         'Are there volume caps on messages, calls, or conversations?',
         'What triggers an overage charge and how is it billed?'])
) + cta(
  'Get your proposal',
  'Start with the free audit.<br>Get a real number.',
  'Book a free AI audit. We review your inquiry volume, call traffic, and current setup, then build an itemized proposal scoped to your specific store. No generic pricing. No contracts. No guesswork.',
  [audit_btn('rs-btn rs-btn--cream rs-arrow'), link_btn(FAQ_URL, 'Read the FAQ', 'rs-btn rs-btn--ink')]
)

# ---------------- BUYER GUIDE ----------------
GUIDE = single_hero(
  'Dealership AI Buyer Guide',
  'What is the best AI<br><span class="rs-red">for a car dealership?</span>',
  'The honest answer: it depends on what your store actually needs. This guide walks through how to evaluate AI for inquiry response, phone coverage, follow-up, and appointment booking, before you sign anything.',
  [audit_btn(), link_btn(COMPARE, 'Compare AI Products')]
) + section('rs-paper',
  head_block('The right question', 'Most dealers are asking <span class="rs-red">the wrong question.</span>', '"What AI should I buy?" is less useful than "What problem am I solving?" Define the job first, then find the tool that does it.') +
  steps3([('Inquiries going unanswered?', 'If internet inquiries sit for more than 5 minutes before a human reaches them, the problem is inquiry response. You need an AI that fires immediately and holds the conversation until a salesperson is available.'),
          ('Phones going to voicemail?', 'If customers call and no one picks up, especially nights and weekends, the problem is phone coverage. You need an AI receptionist that answers live, answers questions, and books appointments.'),
          ('Staff drowning in follow-up?', 'If your BDC or salespeople spend hours on routine follow-up texts and calls, the problem is capacity. You need an AI BDC that handles the volume and hands off only qualified opportunities.')])
) + section('rs-cream',
  head_block('What to look for', 'Five things that separate the real products <span class="rs-red">from the demos.</span>') +
  boxes([('01', 'It\'s configured for your store', 'The best dealership AI is not a generic chatbot. It knows your inventory, your hours, your staff names, and your approved responses. Ask every vendor how their product is specifically configured for your store, and how long that takes.'),
         ('02', 'It works across the right channels', 'Your customers text, call, and chat. An AI that only handles one channel leaves gaps. Confirm exactly which channels are covered in the proposal you receive, and which require additional modules or cost.'),
         ('03', 'It can be tested before you commit', 'Any vendor worth considering will let you call a demo number and submit a test inquiry before you sign. If they won\'t, that tells you something. Test it the way your customers would use it, with a real question about a real vehicle.'),
         ('04', 'The pricing is itemized', 'Require an itemized proposal: setup fee, monthly platform fee, usage-based charges, and per-integration costs. "Starts at" numbers without clear scope are a negotiating tactic, not a real proposal.'),
         ('05', 'The contract has a clear exit', 'Ask about the contract length and what happens to your data, your phone numbers, and your customer data if you leave. A 2-year lock-in on unproven software is a significant risk. Get cancellation terms in writing before signing.'),
         ('06', 'You own the process definition', 'Your AI should follow your dealership\'s process, not a vendor\'s best-practice template. The vendor should document what the AI says and does, and your team should approve it before anything goes live.')])
) + section('rs-dark',
  head_block('What the category covers', 'The dealership AI landscape, <span class="rs-red">briefly.</span>', 'Several companies offer AI for car dealerships. They are not interchangeable. The categories below reflect different product philosophies.') +
  boxes([('01', 'Full-platform solutions', 'Large platforms (like Impel) cover the full customer lifecycle, from inventory merchandising to post-purchase follow-up. They include many modules. Confirm which are in your proposed package and whether you\'ll actually use all of them.'),
         ('02', 'Communication-focused tools', 'Tools like Numa focus on business texting, missed call handling, and service communication. Evaluate whether their strength in one area matches the specific channel where your dealership is losing shoppers.'),
         ('03', 'Voice AI specialists', 'STELLA and similar products focus on AI voice handling for inbound calls. If your primary problem is unanswered phone calls, a voice-first product may fit. Verify what it can actually do with a sales question during a live call.'),
         ('04', 'Custom workforce AI', 'RockstarAI takes a different approach: a fully configured AI workforce (Sales, BDC, Receptionist) built around your specific dealership. No modules to unlock. No generic templates. Tested before launch.')], grid='rs-grid4') +
  '    <div class="rs-btns" style="margin-top:36px">' + link_btn(COMPARE, 'See the Comparison Pages', 'rs-btn rs-btn--cream rs-arrow') + '</div>\n'
) + section('rs-paper',
  head_block('Questions to ask every vendor', 'Bring this list to your next <span class="rs-red">proposal meeting.</span>') +
  qlist(['What exactly does your AI do when an inquiry comes in at 10pm on a Saturday?',
         'How long does onboarding take and what does my team need to provide?',
         'Can I hear the actual voice your AI uses on my dealership\'s phone calls?',
         'Which CRM and DMS integrations are included in the base price?',
         'What happens to my customer data and phone number if I leave the platform?',
         'How is the AI configured for my specific inventory and store hours?',
         'What does your AI say when it doesn\'t know the answer to a question?',
         'How does handoff to a human work and what triggers it?',
         'Can I test the product with a real inquiry before signing the contract?',
         'What is the full contract length and what are the cancellation terms?',
         'What metrics will I see in my reporting dashboard and how often?',
         'Do you serve powersports dealers: motorcycle, ATV, RV, marine?'])
) + cta(
  'Start with a baseline',
  'Get the free AI audit<br>before you buy anything.',
  'We review your response rate, phone coverage, and follow-up process, then tell you honestly where AI fits and what it would actually change. No guesswork. Itemized proposal included.',
  [audit_btn('rs-btn rs-btn--cream rs-arrow'), link_btn(DEMOS, 'Try the AI Demos', 'rs-btn rs-btn--ink')]
)

# ---------------- DEALER RESULTS ----------------
RESULTS = single_hero(
  'Measuring What Matters',
  'What to track when you add AI<br><span class="rs-red">to your dealership.</span>',
  'Knowing the right metrics before you start means you can evaluate your AI setup honestly, not just count conversations. Pull your baseline numbers now, then check at 30, 60, and 90 days after go-live.',
  [audit_btn(), link_btn(FAQ_URL, 'Read the FAQ')]
) + section('rs-paper',
  '    <div class="rs-grid2 rs-metrics">\n' +
  metrics('Response speed', 'First response time and quality.', [
    'How fast an inquiry gets a response matters. So does the response itself. Track both, and track what happens to inquiries that receive a fast response versus those that wait.',
    'Average time from inquiry submission to first response',
    'Percentage of inquiries answered within 5 minutes',
    'After-hours inquiries that received a response vs went unanswered',
    'Inquiries that progressed to appointment after first response',
    'Inquiries that disengaged before getting a response'], '') +
  metrics('Phone coverage', 'Calls answered and handled.', [
    'Missed calls cost deals. Measuring your phone coverage baseline before AI helps you see the actual change after implementation.',
    'Total inbound calls vs calls answered',
    'After-hours call answer rate before and after',
    'Calls that reached a human vs calls that did not',
    'Appointments booked over the phone',
    'Calls transferred correctly to the right department'], '') +
  metrics('Appointments', 'Booked, confirmed, and kept.', [
    'An appointment booked by AI is only valuable if the customer shows up. Track the full chain, not just the booking event.',
    'Appointments booked through AI vs through staff',
    'Appointments confirmed with the customer before the date',
    'Show rate for AI-booked appointments',
    'Appointments rescheduled vs cancelled',
    'Time between first contact and appointment date'], '') +
  metrics('Follow-up', 'Contacts that stayed engaged.', [
    'Most shoppers don\'t buy the first week. Follow-up quality separates stores that convert long-term from those that forget after day three.',
    'Shoppers that received a follow-up within 24 hours',
    'Shoppers that responded to follow-up communication',
    'Days between first contact and purchase for AI-touched shoppers',
    'Shoppers that went dormant vs stayed in active communication'], '') +
  '    </div>\n'
) + section('rs-cream',
  head_block('Staff time', 'What your team <span class="rs-red">stopped doing.</span>', 'One of the clearest AI results is what your team no longer has to handle. Track this alongside customer metrics.') +
  boxes([('01', 'Routine questions', 'Routine questions handled by AI vs escalated to staff'),
         ('02', 'After hours', 'After-hours contacts handled without staff involvement'),
         ('03', 'Repeat follow-up', 'Time spent by sales staff on repeat follow-up tasks'),
         ('04', 'Informed handoffs', 'Handoffs where the customer arrived already informed')], grid='rs-grid4')
) + section('rs-dark',
  head_block('Before you go live', 'Set your baseline <span class="rs-red">now.</span>', 'Pull your current numbers for response time, call answer rate, appointment show rate, and follow-up completion before you launch any AI. Those are your baseline. Use them to evaluate 30, 60, and 90 days after go-live.') +
  '    <p class="rs-fine rs-fine--light">Results depend on your dealership\'s specific configuration, traffic volume, CRM setup, and team participation. RockstarAI cannot guarantee outcome numbers before implementation. Your proposal will define the scope being implemented and what metrics your store will track.</p>\n'
) + cta(
  'Start here',
  'Get the free<br>AI audit.',
  'We look at where your current inquiry handling and phone coverage break down, identify the work RockstarAI could handle, and provide an itemized proposal. You define the success metrics before we start.',
  [audit_btn('rs-btn rs-btn--cream rs-arrow'), link_btn(FAQ_URL, 'Read the FAQ', 'rs-btn rs-btn--ink')]
)
