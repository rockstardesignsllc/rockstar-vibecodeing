from parts import *

# ---------------- BDC ----------------
BDC = tool_hero(
  'RockstarAI BDC',
  'Every internet<br>inquiry answered<br><span class="rs-red">in 12 seconds.</span>',
  'RockstarAI BDC responds to every inquiry from AutoTrader, Cars.com, Facebook and your website in seconds, follows up until they answer and books the appointment. Nights, weekends and holidays included. It sends conversations to your CRM.',
  link_btn(TEXTDEMO, 'Text the AI Demo'),
  ['Average response: 12 seconds', '100% of inquiries answered', 'Follow up that never quits'],
  poster_chat('Wednesday Night', '11:06 PM', [
    ('ai', "Hi Sarah, thanks for your interest in the Tahoe. It's available. Want to come in today or tomorrow?"),
    ('them', 'Tomorrow. What time works?'),
    ('ai', 'I have 4:30 or 6:00. Which is better?'),
    ('them', '6'),
    ('ai', "You're set for 6:00 tomorrow. See you then!"),
  ], '12 SEC', 'Average response', 'Booked by RockstarAI', foot='RockstarAI BDC')
) + problem(
  'Shoppers don\'t disappear. <span class="rs-red">They go cold waiting on you.</span>',
  'Internet inquiries come in around the clock. Most stores answer some of them, some of the time. That\'s where the money leaks.',
  [('Shoppers cool off fast', 'A shopper that waits overnight is already talking to three other stores by morning.'),
   ('Follow up stops too soon', 'One call and one text, then the inquiry gets buried. Most buyers need more than that.'),
   ('BDCs are expensive', 'In house or outsourced, a BDC costs a lot, and it still sleeps, calls in sick and takes weekends off.')]
) + two_stores(
  'Same moment. Two stores.',
  'A Tahoe inquiry lands <span class="rs-red">at 11:06 PM on a Wednesday.</span>',
  'With RockstarAI BDC', 'Appointment set before midnight',
  [('11:06 PM', 'Inquiry comes in from your website.'),
   ('11:06 PM', 'RockstarAI replies in 12 seconds and confirms the Tahoe is available.'),
   ('11:09 PM', 'Appointment set for 6:00 tomorrow.'),
   ('Next day', 'Reminder sent. Sarah shows up ready to drive.')],
  'Called back 11 hours later',
  [('11:06 PM', 'Same shopper, same Tahoe.'),
   ('11:06 PM', 'Auto email: "We\'ll be in touch."'),
   ('Overnight', 'Sarah submits three more inquiries to other stores.'),
   ('10:15 AM', 'Your BDC calls. She\'s already booked somewhere else.')]
) + section('rs-dark',
  head_block('What it does', 'A full BDC that <span class="rs-red">never clocks out.</span>') +
  boxes([('01', '12 second first response', 'Every inquiry gets a real, personal reply in seconds, at any hour.'),
         ('02', 'Persistent follow up', 'Keeps working inquiries by text, email and call until they answer or opt out.'),
         ('03', 'Qualifies every shopper', 'Learns timeline, trade and what they\'re shopping for before your team picks up.'),
         ('04', 'Books and confirms', 'Sets the appointment and sends reminders to cut no shows.'),
         ('05', 'Replace or support your BDC', 'Cover nights, weekends and overflow, or run the whole thing.'),
         ('06', 'Compliant by design', 'TCPA aware messaging, instant STOP handling and registered A2P 10DLC texting.')])
) + PROOF + how([
  ('Get your free AI audit', 'We look at your inquiry sources, response times and follow up and show you exactly where shoppers go cold.'),
  ('We build and test it', 'We connect your inquiry sources, CRM and calendar and build follow up around your process.'),
  ('It goes to work', 'Every inquiry gets answered in 12 seconds and worked until it\'s an appointment or a clear no.'),
]) + faq('Questions about <span class="rs-red">RockstarAI BDC.</span>', [
  ('Does this replace my BDC or help it?', 'Either one. Some stores use it for nights, weekends and overflow. Others replace an outsourced BDC completely.'),
  ('Which inquiry sources does it work with?', 'Third party sites like AutoTrader and Cars.com, your website, Facebook inquiries and more. If it lands in your CRM, RockstarAI can work it.'),
  ('How long does it follow up?', 'As long as your process says to. It keeps going until the shopper books, answers or opts out.'),
  ('Is it compliant?', 'Yes. Messaging is TCPA aware, every text honors STOP instantly, and it runs on registered A2P 10DLC channels.'),
]) + crosssell(['sales', 'service', 'reception', 'calc']) + cta(
  'Free Instant AI Audit',
  'Find out how many shoppers<br>are going cold in your store.',
  'Get your free AI audit and see your real response times, your follow up gaps and what RockstarAI BDC would do about them.',
  CTA_AUDIT_MEET + [link_btn(TEXTDEMO, 'Text the AI Demo', 'rs-btn rs-btn--ink')]
)

# ---------------- SERVICE ----------------
SERVICE = tool_hero(
  'RockstarAI Service',
  'Keep the<br>service drive<br><span class="rs-red">full.</span>',
  'RockstarAI Service books appointments by phone and text, confirms them, sends reminders and handles the common questions, so your advisors can take care of the customers standing in front of them. It sends conversations to your CRM.',
  link_btn(TEL, 'Call the AI Demo'),
  ['Books 24/7 by phone and text', 'Reminders cut no shows', 'Frees up your advisors'],
  poster_call('Inbound call &middot; Service', 'Mike T.', '01:14', '<b>Booked:</b> Oil change and tire rotation, Thursday 9:00 AM. Confirmation text sent.', 'Booked by RockstarAI', 'RockstarAI Service')
) + problem(
  'Your advisors can\'t be on the phone <span class="rs-red">and the drive at the same time.</span>',
  'The busiest hour in service is when the phones ring most. Something always gets dropped.',
  [('The 7:30 AM phone rush', 'Customers call while your advisors are writing up the drive. Calls roll to voicemail.'),
   ('No shows leave bays empty', 'A booked appointment that doesn\'t show is lost labor you can\'t get back.'),
   ('Advisors stuck answering questions', 'Hours, pricing and "is my car ready" calls pull advisors away from paying customers.')]
) + two_stores(
  'Same moment. Two stores.',
  'A customer calls to book service <span class="rs-red">at 7:31 AM on Monday.</span>',
  'With RockstarAI Service', 'Booked in 74 seconds',
  [('7:31 AM', 'RockstarAI answers on the first ring.'),
   ('7:32 AM', 'Oil change and tire rotation booked for Thursday at 9:00.'),
   ('7:32 AM', 'Confirmation text sent.'),
   ('Wednesday', 'Reminder sent. Mike shows up on time.')],
  'Voicemail, then the quick lube',
  [('7:31 AM', 'Same customer calls.'),
   ('7:31 AM', 'Busy signal, then voicemail.'),
   ('7:45 AM', 'He tries once more. Still no answer.'),
   ('8:10 AM', 'He books at the quick lube down the street.')]
) + section('rs-dark',
  head_block('What it does', 'Your best service scheduler, <span class="rs-red">on every line.</span>') +
  boxes([('01', 'Books by phone or text', 'Schedules service appointments around the clock, even before you open.'),
         ('02', 'Confirmations and reminders', 'Every appointment gets confirmed and reminded so customers actually show.'),
         ('03', 'Handles common questions', 'Hours, directions, shuttle and loaner info, and the pricing you approve.'),
         ('04', 'Outbound calls', 'Reaches customers for follow ups and reminders so your team doesn\'t have to dial.'),
         ('05', 'Routes to your advisors', 'Anything that needs a person goes to the right advisor with notes attached.'),
         ('06', 'Multilingual', 'Serves customers in their own language so every call gets handled.')])
) + PROOF + how([
  ('Get your free AI audit', 'We look at your service call volume, missed calls and no shows and show you what it\'s costing you.'),
  ('We build and test it', 'We set RockstarAI up with your services, hours, advisors and process, then test it with real calls.'),
  ('It goes to work', 'Every service call gets answered, booked and reminded while your advisors work the drive.'),
]) + faq('Questions about <span class="rs-red">RockstarAI Service.</span>', [
  ('Does it connect to our scheduling tools?', 'We connect it to the calendar and tools your store uses during setup, so appointments land where your team already looks.'),
  ('Can it make outbound calls?', 'Yes. RockstarAI handles inbound and outbound calls, including follow ups and reminders.'),
  ('What if a customer is upset?', 'It hands the call to the right advisor right away with notes, so the customer doesn\'t have to start over.'),
  ('Does it speak other languages?', 'Yes. RockstarAI offers multilingual support so no customer gets lost in translation.'),
]) + crosssell(['sales', 'bdc', 'reception', 'calc']) + cta(
  'Free Instant AI Audit',
  'Find out how many service<br>calls you\'re missing.',
  'Get your free AI audit and see exactly how many appointments RockstarAI Service could add to your drive.',
  CTA_AUDIT_MEET + [link_btn(TEL, 'Call the AI Demo', 'rs-btn rs-btn--ink')]
)

# ---------------- RECEPTION ----------------
RECEPTION = tool_hero(
  'RockstarAI Reception',
  'Every call<br>answered.<br><span class="rs-red">Every time.</span>',
  'RockstarAI Reception picks up every call on the first ring, answers the common questions and routes callers to sales, service, parts or finance with full notes. Never on lunch. Never on vacation. It sends conversations to your CRM.',
  link_btn(TEL, 'Call the AI Demo'),
  ['First ring, every ring', '24/7 including holidays', 'Smart routing with notes'],
  poster_call('Inbound call &middot; Main line', 'New caller', '00:38', '<b>Routed:</b> Sales question about a trade in. Transferred to the desk with full notes.', 'Answered by RockstarAI', 'RockstarAI Reception')
) + problem(
  'Every missed call is a customer <span class="rs-red">calling someone else.</span>',
  'Your phone is still where the most serious buyers and service customers reach you. Voicemail isn\'t an answer.',
  [('Calls roll to voicemail', 'Busy lines, lunch breaks and holidays all send callers to a voicemail most of them never leave.'),
   ('Your front desk is overloaded', 'One person juggling phones, walk ins and transfers means somebody always waits.'),
   ('After hours goes dark', 'Callers after closing reach nobody, so they call the next store on the list.')]
) + two_stores(
  'Same moment. Two stores.',
  'A buyer calls the main line <span class="rs-red">at 5:52 PM on Saturday.</span>',
  'With RockstarAI Reception', 'Answered and routed in 38 seconds',
  [('5:52 PM', 'RockstarAI answers on the first ring.'),
   ('5:52 PM', 'Learns it\'s a trade in question on a used truck.'),
   ('5:53 PM', 'Transfers to the sales desk with full notes.'),
   ('5:58 PM', 'Appointment set for Monday morning.')],
  'Rang out, called the next store',
  [('5:52 PM', 'Same caller, same question.'),
   ('5:52 PM', 'Rings eight times, then voicemail.'),
   ('5:53 PM', 'Hangs up without leaving a message.'),
   ('5:55 PM', 'Calls the next dealer on Google.')]
) + section('rs-dark',
  head_block('What it does', 'The receptionist who <span class="rs-red">never takes a break.</span>') +
  boxes([('01', 'Answers every call', 'First ring, 24/7, including nights, weekends and holidays.'),
         ('02', 'Handles common questions', 'Hours, directions, inventory basics and anything else you approve.'),
         ('03', 'Smart routing', 'Gets callers to sales, service, parts or finance with notes attached.'),
         ('04', 'Messages that get delivered', 'Takes detailed messages and sends them to the right person by text or email.'),
         ('05', 'Inbound and outbound', 'Handles incoming calls and can place outbound calls for follow ups.'),
         ('06', 'Multilingual', 'Greets and helps callers in their own language.')])
) + PROOF + how([
  ('Get your free AI audit', 'We look at your call volume, missed calls and after hours calls and show you what they\'re worth.'),
  ('We build and test it', 'We set RockstarAI up with your departments, hours, routing rules and common questions, then test it.'),
  ('It goes to work', 'Every call gets answered on the first ring and every caller gets to the right person.'),
]) + faq('Questions about <span class="rs-red">RockstarAI Reception.</span>', [
  ('Does it replace my receptionist?', 'It can cover every call, or back up your team during busy times, lunch and after hours. You decide.'),
  ('Can it transfer calls to a live person?', 'Yes. It routes callers to the right department or person with notes so nobody repeats themselves.'),
  ('What happens after hours?', 'RockstarAI answers, handles the question or takes a detailed message, and books appointments when it can.'),
  ('Does it sound like a robot?', 'Call the demo line at 866.521.3366 and hear for yourself. It asks what you sell and tailors the call to you.'),
]) + crosssell(['sales', 'bdc', 'service', 'calc']) + cta(
  'Free Instant AI Audit',
  'Find out how many calls<br>your store is missing.',
  'Get your free AI audit and see how many calls go unanswered in your store and what they\'re worth.',
  CTA_AUDIT_MEET + [link_btn(TEL, 'Call the AI Demo', 'rs-btn rs-btn--ink')]
)
