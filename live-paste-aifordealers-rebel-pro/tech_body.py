from parts import *

def sol(idx, bg, flip, eyebrow, h2, p, checks, btns, visual, anchor):
    lis = ''.join('<li>' + c + '</li>' for c in checks)
    return ('\n<section class="rs-sol ' + bg + (' rs-sol--flip' if flip else '') + '" id="' + anchor + '"><div class="rs-wrap">\n'
            '  <div class="rs-copy">\n    <span class="rs-eyebrow">' + eyebrow + '</span>\n    <h2 class="rs-d">' + h2 + '</h2>\n    <p>' + p + '</p>\n'
            '    <ul class="rs-checks">' + lis + '</ul>\n'
            '    <div class="rs-btns">' + ''.join(btns) + '</div>\n  </div>\n' + visual + '\n</div></section>\n')

SCORE = ('  <div class="rs-poster rs-stripes-ink" aria-hidden="true">\n'
         '    <div class="rs-poster__bar"><span>Call scored &middot; Sales</span><span>6:53</span></div>\n'
         '    <div class="rs-pcard">\n'
         '      <div class="rs-pcard__top"><span>Inbound call from a shopper</span><span>Call Coach</span></div>\n'
         '      <ul class="rs-score">\n'
         '        <li><span>Greeting and name</span><b class="rs-score--ok">Nailed it</b></li>\n'
         '        <li><span>Handled the price question</span><b class="rs-score--tune">Tune up</b></li>\n'
         '        <li><span>Asked for the appointment</span><b class="rs-score--ok">Nailed it</b></li>\n'
         '      </ul>\n'
         '    </div>\n' + poster_foot('RockstarAI Call Coach') + '  </div>')

TECH = tool_hero(
  'RockstarAI Tools',
  'Technology that<br>books more<br><span class="rs-red">appointments.</span>',
  'Sales, BDC, Service and Reception. Text, phone, web, email and social. RockstarAI moves every inquiry forward without slowing your team down. It sends conversations to your CRM.',
  link_btn(DEMOS, 'Try the Demos'),
  ['Average response: 12 seconds', 'Four tools, one workforce', 'Live in 14 days'],
  poster_chat('New internet inquiry', 'Just now', [
    ('them', 'Still available?'),
    ('ai', 'Yes. Want to stop in today?'),
    ('them', 'What time?'),
    ('ai', 'I have 5:30 or 6:15 open. Which works?'),
  ], '12 SEC', 'Average response', 'Answered in 12 seconds', foot='RockstarAI Tools')
) + section('rs-paper',
  head_block('How it works', 'Inquiry comes in. <span class="rs-red">Momentum stays alive.</span>', 'RockstarAI responds fast, handles the questions and keeps the conversation moving toward the appointment.') +
  steps3([('Inquiry arrives', 'A call, text, web chat, email or DM comes in at any hour.'),
          ('AI engages instantly', 'RockstarAI answers in your store\'s voice and handles the real questions.'),
          ('Appointment moves forward', 'Name, contact, day and time captured. Confirmation sent. Your team gets a buyer.')])
) + section('rs-cream rs-sec--tight', head_block('Your AI workforce', 'Four tools. <span class="rs-red">One team that never clocks out.</span>', center=True)) + \
sol(1, 'rs-paper', False, 'RockstarAI Sales', 'Sells while your team <span class="rs-red">is on the floor.</span>',
    'Answers the questions that decide deals: availability, trade value, payments and timing. Then it books the test drive.',
    ['Inventory questions answered from your live feed', 'Trade details captured before the first call', 'Test drives booked and confirmed automatically'],
    [link_btn('https://aifordealers.com/rockstarai-sales', 'See RockstarAI Sales', 'rs-btn rs-btn--red rs-arrow'), audit_btn('rs-btn rs-btn--line'), meet_btn('rs-btn rs-btn--line')],
    poster_chat('Saturday Night', '8:14 PM', [
      ('them', 'Is the F150 still available?'),
      ('ai', 'Yes! The blue XLT, stock #F24891. Want to see it tomorrow?'),
      ('them', 'Can I come at 10?'),
      ('ai', "You're booked for 10:00 AM. Reply STOP to opt out."),
    ], '', '', 'Booked by RockstarAI', foot='RockstarAI Sales'), 'sales') + \
sol(2, 'rs-cream', True, 'RockstarAI BDC', 'Every internet inquiry answered <span class="rs-red">in seconds. Every time.</span>',
    'Inquiries from AutoTrader, Cars.com, Facebook and your website get a real answer in 12 seconds, then follow up until they show.',
    ['12 second first response, day or night', 'Follow up that doesn\'t quit after one text', 'Ready buyers handed to your team in real time'],
    [link_btn('https://aifordealers.com/rockstarai-bdc', 'See RockstarAI BDC', 'rs-btn rs-btn--red rs-arrow'), audit_btn('rs-btn rs-btn--line'), meet_btn('rs-btn rs-btn--line')],
    poster_chat('Wednesday Night', '11:06 PM', [
      ('ai', "Hi Sarah, thanks for your interest in the Tahoe. It's available. Want to come in today or tomorrow?"),
      ('them', 'Tomorrow. What time works?'),
      ('ai', 'I have 4:30 or 6:00. Which is better?'),
      ('them', '6'),
    ], '', '', 'Booked by RockstarAI', foot='RockstarAI BDC'), 'bdc') + \
sol(3, 'rs-paper', False, 'RockstarAI Service', 'Keep the service drive <span class="rs-red">full.</span>',
    'Books appointments, confirms them and sends reminders so customers actually show up and your advisors can focus on the drive.',
    ['Service appointments booked by phone or text', 'Confirmations and reminders sent automatically', 'Status questions handled without tying up advisors'],
    [link_btn('https://aifordealers.com/rockstarai-service', 'See RockstarAI Service', 'rs-btn rs-btn--red rs-arrow'), audit_btn('rs-btn rs-btn--line'), meet_btn('rs-btn rs-btn--line')],
    poster_call('Inbound call &middot; Service', 'Mike T.', '01:14', '<b>Booked:</b> Oil change and tire rotation, Thursday 9:00 AM. Confirmation text sent.', 'Booked by RockstarAI', 'RockstarAI Service'), 'service') + \
sol(4, 'rs-cream', True, 'RockstarAI Reception', 'Every call answered. <span class="rs-red">Every caller routed.</span>',
    'Never on lunch. Never on vacation. RockstarAI answers every call, handles hours, directions and common questions, and gets callers to the right person.',
    ['Inbound and outbound calls, 24/7', 'Routes to sales, service or parts', 'Multilingual support for every caller'],
    [link_btn('https://aifordealers.com/rockstarai-reception', 'See RockstarAI Reception', 'rs-btn rs-btn--red rs-arrow'), audit_btn('rs-btn rs-btn--line'), meet_btn('rs-btn rs-btn--line')],
    poster_call('Inbound call &middot; Main line', 'New caller', '00:38', '<b>Routed:</b> Sales question about a trade in. Transferred to the desk with full notes.', 'Answered by RockstarAI', 'RockstarAI Reception'), 'reception') + \
section('rs-dark',
  head_block('Every channel', 'Built for the channels <span class="rs-red">dealers actually use.</span>', 'Not a basic chatbot. A connected response layer that turns more interest into appointments.') +
  boxes([('Text', 'Fast two way conversations that keep shoppers engaged while your team handles the floor.'),
         ('Phone', 'Voice AI that answers fast and keeps the call from dying on the vine.'),
         ('Web', 'Captures website interest the moment it shows up and gives the shopper a next step.'),
         ('Email and Social', 'Consistent across inboxes and DMs without dropped balls or slow handoffs.')], grid='rs-grid4')
) + '\n<section class="rs-sol rs-paper" id="call-coach"><div class="rs-wrap">\n  <div class="rs-copy">\n    <span class="rs-eyebrow">For your human team</span>\n    <h2 class="rs-d">AI covers the phones. <span class="rs-red">Call Coach makes your people better on them.</span></h2>\n    <h3 class="rs-d rs-subh">RockstarAI Call Coach: every call scored. Every rep coached.</h3>\n    <p>Call Coach scores every inbound sales, BDC and service call against your own phone script and sends the rep and their manager a coaching page within minutes.</p>\n    <ul class="rs-checks"><li>Every real inbound call scored automatically</li><li>Wins first, then the exact words to say next time</li><li>7 AM manager digest and a 30 day dashboard by rep</li></ul>\n    <div class="rs-btns">' + link_btn(CALLCOACH, 'See RockstarAI Call Coach', 'rs-btn rs-btn--red rs-arrow') + meet_btn('rs-btn rs-btn--line').replace('<a ', '<a data-rs-keep-label="1" ', 1).replace('Book a Meeting', 'Book a Call Coach Demo') + '</div>\n  </div>\n' + SCORE + '\n</div></section>\n' + \
section('rs-cream',
  head_block('More than a chatbot', 'It doesn\'t just answer. <span class="rs-red">It moves the buyer.</span>', 'Built to connect with shoppers, qualify them, answer questions and move them to the next step with less friction.') +
  boxes([('01', 'Tailored conversations', 'Matches your dealership brand, your process and the way your team actually talks.'),
         ('02', 'Always on', 'Instant engagement keeps opportunities alive when nobody is free in the moment.'),
         ('03', 'Appointment focused', 'The goal isn\'t just answering questions. The goal is getting the customer in the door.'),
         ('04', 'Fast', 'Responds instantly so shoppers don\'t cool off while your team is tied up.')], grid='rs-grid4')
) + faq('Questions dealers <span class="rs-red">ask first.</span>', [
  ('Is there a contract?', 'No. RockstarAI is month to month with no long-term contract. It has to earn its keep every month, and if it doesn\'t, you cancel.'),
  ('How long does setup take?', 'Most stores are live in 14 days once onboarding details are complete.'),
  ('Will it fit our workflow?', 'Yes. It\'s built around real dealership workflows, your CRM and your team, so it removes friction instead of adding it.'),
  ('Can I start with just one tool?', 'Yes. Most stores start where they\'re most short handed, like Reception or BDC, and add more once they see it work.'),
], eyebrow='Quick answers') + cta(
  'Ready to work smarter',
  'See what RockstarAI would do<br>in your store.',
  'Get your free AI audit, test the demos and see how RockstarAI helps your dealership respond faster and book more appointments.',
  CTA_AUDIT_MEET + [link_btn(DEMOS, 'Try the Demos', 'rs-btn rs-btn--ink')]
)
