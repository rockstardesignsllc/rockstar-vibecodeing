# Week 2 (Dec 14-19, 2026). Theme: The Overpay Math.
# Each idea: day, slot, brand, account, LinkedIn text, slides (4), short caption for Instagram/TikTok.
# Slide kinds: S=statement(eye,h,sub) N=number(eye,num,sub) C=chat(eye,h,[(who,text)],sub)
#              R=receipt(eye,h,[(label,val)],(label,val),sub) K=contract(eye,h) A=cta(eye,h,sub,pill)
# All dollar figures are labeled examples, never claims about a real vendor or a real client.
THEME = "The Overpay Math"
IDEAS = [
# ---------------- MON 12/14 ----------------
dict(day=0, slot=1, brand="dealers", acct="personal",
 text="""$1,800 a month. 4 features used.

That's $450 per feature. Every month.

(Example math. Plug in your own numbers.)

Most dealers I talk to can't name half of what they're paying for. They just know the invoice shows up.

Here's a 10-minute exercise before you renew anything:
- List every tool
- Write the monthly cost
- Circle the features your team used this month

Divide. Then decide if you still feel good about it.""",
 slides=[("N","Example monthly bill","$1,800","4 features actually used."),
         ("N","Per feature, per month","$450","Still feel good about it?"),
         ("R","Try this before you renew","Do the <em>math.</em>",[("Every tool","List it"),("Monthly cost","Write it"),("Features used","Circle them")],("Cost per feature","Divide"),"Example math. Plug in your own numbers."),
         ("A","RockstarAI for dealers","Pay for what you <em>use.</em>","No contract. Priced to your store's size and lead volume.","Link in bio")],
 caption="$1,800 a month, 4 features used. That's $450 per feature (example math). Do yours before you renew. Link in bio. #cardealer #dealership #automotive"),
dict(day=0, slot=1, brand="dealers", acct="page",
 text="""A new internet lead comes in at 8:52 PM.

RockstarAI texts back in seconds. Answers the question. Offers two times. Books the visit.

Your team walks in at 9 AM to an appointment, not a cold lead.

No contract. Priced to your store's size and lead volume.

See how it works in the first comment.""",
 slides=[("S","8:52 PM","A new lead <em>comes in.</em>","Your team went home an hour ago."),
         ("C","RockstarAI answers","Seconds, <em>not hours.</em>",[("them","Is the white Explorer still available?"),("me","It is! Want to see it tomorrow at 10 or 1?"),("them","10 works")],"Booked before your team woke up."),
         ("S","9:00 AM","An appointment. <em>Not a cold lead.</em>",""),
         ("A","AIforDealers.com","No contract. <em>Every lead answered.</em>","Priced to your store's size and lead volume.","Link in bio")],
 caption="Lead at 8:52 PM, appointment by 8:53. RockstarAI for car dealers, no contract. Link in bio. #cardealer #ai #automotive"),
dict(day=0, slot=2, brand="powersports", acct="personal",
 text="""Count the logins.

Website chat. Texting. Email. CRM. Reviews. Quote tool.

Six logins. Six bills. Six renewals. Six "account managers."

Say each runs $250 a month. That's $1,500 a month, $18,000 a year. (Example math.)

And none of them talk to each other, so your team copies and pastes all day.

Powersports dealers: you don't have a software problem. You have a software pile.""",
 slides=[("N","Logins at a typical store","6","Six bills. Six renewals. Six account managers."),
         ("R","Example math","The <em>pile</em> adds up.",[("6 tools x $250","$1,500/mo"),("x 12 months","$18,000/yr"),("Talking to each other","None")],("Copy and paste","All day"),"Example math. Plug in your own numbers."),
         ("S","The real problem","Not a software problem. <em>A software pile.</em>",""),
         ("A","AIforPowersports.com","One place. <em>No contract.</em>","Priced to your store and lead volume.","Link in bio")],
 caption="6 logins, 6 bills, 6 renewals. You don't have a software problem, you have a software pile. Link in bio. #powersports #motorcycledealer #dealership"),
dict(day=0, slot=2, brand="powersports", acct="page",
 text="""Missed-call math for a powersports store.

Say you get 300 calls a month and miss 20% of them. That's 60 people a month who didn't get an answer.

If even a few of those were ready to buy, that's real money walking to the next dealer. (Example math. Use your own call log.)

RockstarAI answers every call and text, 24/7, and books the visit.

See it in the first comment.""",
 slides=[("N","Example: calls missed per month","60","300 calls x 20% missed."),
         ("S","Who were they?","Some of them were <em>ready to buy.</em>","They called the next dealer instead."),
         ("C","RockstarAI answers","Every call. <em>Every text.</em>",[("them","Do you service Sea-Doos?"),("me","We do! Want a spot Tuesday at 9 or Wednesday at 2?"),("them","Tuesday at 9")],""),
         ("A","AIforPowersports.com","Answer <em>all</em> of them.","No contract. Priced to your store.","Link in bio")],
 caption="300 calls, 20% missed = 60 people a month who didn't get an answer (example math). RockstarAI answers every one. Link in bio. #powersports #boatdealer #ai"),
dict(day=0, slot=3, brand="texting", acct="personal",
 text="""You're paying for 10,000 contacts. You have 212.

New business owners get sold the "growth" plan on day one. Then they pay for room they won't need for years.

Buy the shoes that fit now. Upgrade when your feet grow.

Your first 212 customers don't need enterprise software. They need a text from you.""",
 slides=[("N","Contacts you're paying for","10,000","Contacts you actually have: 212."),
         ("S","The day-one upsell","The <em>growth plan</em> before you've grown.",""),
         ("S","Simple rule","Buy the shoes that <em>fit now.</em>","Upgrade when your feet grow."),
         ("A","RockstarTexting.app","Start small. <em>No contract.</em>","Contacts, texts, coupons and punch cards in one tool.","Link in bio")],
 caption="Paying for 10,000 contacts when you have 212? Buy the shoes that fit now. Link in bio. #smallbusiness #startup #entrepreneur"),
dict(day=0, slot=3, brand="texting", acct="page",
 text="""What's inside Rockstar Texting:

- Contacts, tags and lists
- One-off texts and scheduled campaigns
- Drip sequences that follow up for you
- Text coupons you can track
- Digital punch cards
- Referral rewards
- One inbox for every reply

One tool. Built for businesses just getting started. No contract.

Link in the first comment.""",
 slides=[("S","Rockstar Texting","Everything a new business <em>actually needs.</em>",""),
         ("R","What's inside","One tool. <em>Seven jobs.</em>",[("Contacts and lists","Yes"),("Campaigns and drips","Yes"),("Coupons and punch cards","Yes"),("Referrals and inbox","Yes")],("Contract","None"),""),
         ("C","Looks like this","Simple. <em>Fast.</em>",[("me","Hi Maria! Bring a friend this week and you both get 10% off 🎉"),("them","Telling my sister right now")],""),
         ("A","RockstarTexting.app","Start today. <em>No contract.</em>","","Link in bio")],
 caption="Contacts, campaigns, drips, coupons, punch cards, referrals and one inbox. Rockstar Texting, no contract. Link in bio. #smallbusiness #textmarketing #crm"),
# ---------------- TUE 12/15 ----------------
dict(day=1, slot=1, brand="powersports", acct="personal",
 text="""Per-seat pricing punishes you for hiring.

Spring hits. You add two salespeople and a service writer.

Your software bill jumps before they sell a single thing.

Then fall comes, you cut back, and the bill... usually doesn't.

Price should follow your business, not your headcount. Lead volume goes up, you pay more. It goes down, you pay less. That's fair.""",
 slides=[("S","For powersports dealers","Per-seat pricing <em>punishes</em> you for hiring.",""),
         ("S","Spring","3 new hires. The bill jumps <em>before they sell anything.</em>",""),
         ("S","Fall","You cut back. The bill <em>usually doesn't.</em>",""),
         ("A","AIforPowersports.com","Price that follows <em>your season.</em>","Priced to lead volume. No contract.","Link in bio")],
 caption="Per-seat pricing punishes you for hiring for spring. Price should follow your season, not your headcount. Link in bio. #powersports #motorcycle #dealership"),
dict(day=1, slot=1, brand="powersports", acct="page",
 text="""Powersports Deal Desk.

Payment, tax and a clean quote in under a minute.

Sales tax by the customer's ZIP code. Freight and setup built in. Terms from 24 to 144 months.

Your sales team stops doing math on a napkin and starts closing.

No contract. Link in the first comment.""",
 slides=[("S","Powersports Deal Desk","A clean quote in <em>under a minute.</em>",""),
         ("R","What's on the quote","Every number. <em>No napkin.</em>",[("Sales tax","By ZIP"),("Freight and setup","Built in"),("Terms","24-144 mo")],("Contract","None"),""),
         ("S","The result","Less math. <em>More closing.</em>",""),
         ("A","AIforPowersports.com","See the <em>Deal Desk.</em>","Built for powersports dealers.","Link in bio")],
 caption="Payment, tax by ZIP, freight and setup in one quote, in under a minute. Powersports Deal Desk, no contract. Link in bio. #powersports #boatdealer #atv"),
dict(day=1, slot=2, brand="texting", acct="personal",
 text="""Do the math on your email tool.

Say you pay $60 a month and send 4 emails to 500 people. If 15% open, that's 300 opens a month.

20 cents per open. For an email they skimmed for two seconds. (Example math.)

Now look at what your customers actually read: texts.

Spend where the eyeballs are.""",
 slides=[("R","Example math","Your email tool, <em>per open.</em>",[("Monthly cost","$60"),("Emails sent","4 x 500"),("Opened (15%)","300")],("Per open","$0.20"),"Example math. Plug in your own numbers."),
         ("S","And then","They skimmed it for <em>two seconds.</em>",""),
         ("S","Meanwhile","Texts get <em>read.</em>","Spend where the eyeballs are."),
         ("A","RockstarTexting.app","Text your <em>customers.</em>","No contract.","Link in bio")],
 caption="Example math: $60 email tool, 300 opens = 20 cents per skim. Spend where the eyeballs are. Link in bio. #smallbusiness #textmarketing #marketingtips"),
dict(day=1, slot=2, brand="texting", acct="page",
 text="""Write Friday's offer on Monday.

Rockstar Texting lets you schedule a campaign to your list, a tag or everyone.

Set it. Go run your business. It sends itself at 11 AM Friday.

No "I forgot to send the promo" weekends.

Link in the first comment.""",
 slides=[("S","Scheduled campaigns","Write Friday's offer <em>on Monday.</em>",""),
         ("C","Friday, 11:00 AM","Sent <em>itself.</em>",[("me","Weekend special: free drink with any combo, today through Sunday 🍔"),("them","See you at lunch")],""),
         ("S","No more","\"I forgot to send <em>the promo.\"</em>",""),
         ("A","RockstarTexting.app","Set it. <em>Forget it.</em>","No contract.","Link in bio")],
 caption="Write Friday's offer on Monday. It sends itself. Rockstar Texting, no contract. Link in bio. #smallbusiness #marketing #textmarketing"),
dict(day=1, slot=3, brand="hub", acct="personal",
 text="""The setup fee is the tell.

If a vendor charges you thousands to "onboard" you, ask what you're actually paying for.

Sometimes it's real work. Often it's a down payment on the contract, so leaving feels expensive later.

Good onboarding pays for itself. You shouldn't need to be trapped to make it worth it.

Ask for the setup fee line by line. Watch what happens.""",
 slides=[("S","Hot take","The setup fee is <em>the tell.</em>",""),
         ("S","Ask yourself","What are you <em>actually</em> paying for?","Sometimes it's real work. Often it's a down payment on the trap."),
         ("R","Ask for it line by line","Show me <em>the work.</em>",[("Onboarding","What exactly?"),("Training","How many hours?"),("Data import","How much data?")],("Unexplained","Walk"),""),
         ("A","RockstarInfo.com","No contract. <em>No games.</em>","Priced to your size and lead volume.","Link in bio")],
 caption="The setup fee is the tell. Ask for it line by line and watch what happens. Link in bio. #business #smallbusiness #ai"),
dict(day=1, slot=3, brand="hub", acct="page",
 text="""How Rockstar pricing works, with two examples.

Business A: 2 people, 50 leads a month.
Business B: 40 people, 2,000 leads a month.

Same tools. Same support. Very different bills, because they're very different businesses.

That's it. That's the whole pricing model. No contract either way.

Details in the first comment.""",
 slides=[("S","Rockstar pricing","Two businesses. <em>Two bills.</em>",""),
         ("R","Business A","Small shop. <em>Small bill.</em>",[("Team","2 people"),("Leads","50 a month"),("Tools","All of them")],("Contract","None"),"Example businesses."),
         ("R","Business B","Big group. <em>Bigger bill.</em>",[("Team","40 people"),("Leads","2,000 a month"),("Tools","All of them")],("Contract","None"),"Example businesses."),
         ("A","RockstarInfo.com","Priced to <em>you.</em>","Size and lead volume. That's it.","Link in bio")],
 caption="Two businesses, same tools, different bills. Priced to size and lead volume, no contract. Link in bio. #business #pricing #ai"),
# ---------------- WED 12/16 ----------------
dict(day=2, slot=1, brand="texting", acct="personal",
 text="""A $99 tool you never open costs $1,188 a year.

That's not a subscription. That's a donation.

Go to your bank statement right now. Find one charge you forgot about. Cancel it.

Then put that money into the one thing that brings customers back: talking to them.""",
 slides=[("N","$99 a month you never use","$1,188","Per year. For nothing."),
         ("S","Call it what it is","Not a subscription. <em>A donation.</em>",""),
         ("S","Do this today","Find one charge you forgot about. <em>Cancel it.</em>",""),
         ("A","RockstarTexting.app","Spend on what <em>brings them back.</em>","No contract.","Link in bio")],
 caption="A $99 tool you never open costs $1,188 a year. That's a donation. Cancel one today. Link in bio. #smallbusiness #entrepreneur #budget"),
dict(day=2, slot=1, brand="texting", acct="page",
 text="""Every customer reply in one inbox.

Coupon questions. "Are you open Sunday?" "Can I book for Friday?"

No more scrolling your personal phone. No more missed replies.

Rockstar Texting keeps the whole conversation in one place, for you and your team.

Link in the first comment.""",
 slides=[("S","One inbox","Every reply. <em>One place.</em>",""),
         ("C","Monday morning","Nothing <em>missed.</em>",[("them","Are you open Sunday?"),("me","10 to 4! Want me to hold a spot?"),("them","Yes please, 11")],""),
         ("S","Not your personal phone","Your business texts <em>stay with the business.</em>",""),
         ("A","RockstarTexting.app","One inbox. <em>No contract.</em>","","Link in bio")],
 caption="Every customer reply in one inbox, not your personal phone. Rockstar Texting, no contract. Link in bio. #smallbusiness #customerservice #textmarketing"),
dict(day=2, slot=2, brand="hub", acct="personal",
 text="""The annual prepay "discount" is a loan you give your vendor.

Pay 12 months up front, save 2 months. Sounds great.

Now they have your cash, and you have zero leverage if the product slips in month 3.

Month to month keeps everyone honest. If they're good, you stay. If they're not, you're gone.

Leverage is worth more than two months.""",
 slides=[("S","Hot take","The prepay discount is <em>a loan to your vendor.</em>",""),
         ("R","The deal","Looks <em>great.</em>",[("Pay up front","12 months"),("You save","2 months"),("Your leverage","Gone")],("If it slips in month 3","Too bad"),""),
         ("S","Month to month","Keeps <em>everyone honest.</em>",""),
         ("A","RockstarInfo.com","Keep your <em>leverage.</em>","No contracts. Ever.","Link in bio")],
 caption="Annual prepay discount? You just gave your vendor a loan and lost your leverage. Link in bio. #business #smallbusiness #finance"),
dict(day=2, slot=2, brand="hub", acct="page",
 text="""5 questions to ask before you renew any software:

1. What did we actually use this year?
2. What does it cost per user who logs in?
3. What happens if we leave next month?
4. What's the exit fee, in writing?
5. Would we buy this today at this price?

If #5 is "no," you already know.

More in the first comment.""",
 slides=[("S","Before you renew","5 questions. <em>2 minutes.</em>",""),
         ("R","Ask these","Read <em>before you sign.</em>",[("1. What did we use?","?"),("2. Cost per real user?","?"),("3. Leave next month?","?"),("4. Exit fee in writing?","?")],("5. Buy it again today?","Yes / No"),""),
         ("S","The only one that matters","If #5 is no, <em>you already know.</em>",""),
         ("A","RockstarInfo.com","No contract. <em>No exit fee.</em>","","Link in bio")],
 caption="5 questions to ask before you renew any software. If #5 is no, you already know. Link in bio. #business #smallbusiness #ai"),
dict(day=2, slot=3, brand="dealers", acct="personal",
 text="""What do your tools cost per car sold?

Say your store spends $6,000 a month on lead and communication tools and sells 30 cars.

That's $200 a car before anyone says hello. (Example math. Use your own numbers.)

Nobody tracks this. Everybody should.

Run it for your store this week. Then ask which tools earned their share.""",
 slides=[("R","Example store","Tools <em>per car sold.</em>",[("Tools per month","$6,000"),("Cars sold","30")],("Per car","$200"),"Example math. Use your own numbers."),
         ("S","Before anyone","Says <em>hello.</em>",""),
         ("S","This week","Which tools <em>earned their share?</em>",""),
         ("A","RockstarAI for dealers","Priced to <em>your store.</em>","No contract.","Link in bio")],
 caption="Example: $6,000 a month in tools, 30 cars sold = $200 a car before anyone says hello. Run your numbers. Link in bio. #cardealer #dealership #automotive"),
dict(day=2, slot=3, brand="dealers", acct="page",
 text="""RockstarAI Call Coach scores every sales call so your managers don't have to listen to all of them.

The score shows up. The coaching note shows up. The morning summary lands in the manager's inbox.

Your managers coach the 3 calls that matter instead of guessing.

Car dealers: comment CALL and we'll send you a free month.""",
 slides=[("S","RockstarAI Call Coach","Every call <em>scored.</em>","Your managers don't have to listen to all of them."),
         ("R","On every call","Score. Notes. <em>Summary.</em>",[("Call score","Every call"),("Coaching note","Every rep"),("Morning summary","Every manager")],("Calls a manager listens to","The 3 that matter"),""),
         ("S","The result","Coach the right calls. <em>Stop guessing.</em>",""),
         ("A","RockstarAI Call Coach","Comment <em>CALL</em>","Get one month free.","Comment CALL")],
 caption="Every sales call scored, every rep coached, every manager gets a morning summary. Car dealers: comment CALL for a free month. #cardealer #salestraining #automotive"),
# ---------------- THU 12/17 ----------------
dict(day=3, slot=1, brand="hub", acct="personal",
 text="""The most expensive software is the one your team won't use.

You pay full price. They go back to sticky notes and their personal phones.

Now you're paying twice: once for the tool, once for the mess.

Before you buy anything, ask the person who'll use it every day. Not the owner. Not the vendor. The user.""",
 slides=[("S","Hard truth","The most expensive software is <em>the one nobody uses.</em>",""),
         ("S","So you pay","Twice. <em>The tool and the mess.</em>",""),
         ("S","Before you buy","Ask the <em>user.</em>","Not the owner. Not the vendor."),
         ("A","RockstarInfo.com","Built to <em>actually get used.</em>","No contract, so we have to be.","Link in bio")],
 caption="The most expensive software is the one your team won't use. Ask the user before you buy. Link in bio. #business #smallbusiness #leadership"),
dict(day=3, slot=1, brand="hub", acct="page",
 text="""Free AI audit. About 10 minutes.

Rex, our AI, asks a few questions about your business and shows you:
- Where leads slip through the cracks
- What happens to calls after hours
- Where AI saves you the most time and money

No pitch deck. No contract at the end. Start it from the first comment.""",
 slides=[("S","Free AI audit","Find out where <em>your money is leaking.</em>",""),
         ("R","Rex checks","3 things. <em>10 minutes.</em>",[("Lead leaks","Found"),("After-hours calls","Found"),("Time AI saves","Found")],("Cost","$0"),""),
         ("S","At the end","No pitch deck. <em>No contract.</em>",""),
         ("A","aiaudit.rockstarinfo.com","Get your <em>free</em> audit.","About 10 minutes.","Link in bio")],
 caption="Free AI audit: Rex shows you where leads and money are leaking. About 10 minutes, no contract. Link in bio. #business #ai #smallbusiness"),
dict(day=3, slot=2, brand="dealers", acct="personal",
 text="""What does your BDC cost per appointment?

Say 3 BDC reps at $4,000 a month each set 150 appointments. That's $80 an appointment. (Example math.)

Now ask: how many of those leads came in after 6 PM and waited until morning?

Your BDC isn't overpaid. It's overloaded. Let AI take the night shift and the first touch so your people work the hot ones.""",
 slides=[("R","Example BDC","Cost <em>per appointment.</em>",[("3 reps x $4,000","$12,000/mo"),("Appointments set","150")],("Per appointment","$80"),"Example math. Use your own numbers."),
         ("S","Then ask","How many leads <em>waited until morning?</em>",""),
         ("S","Not overpaid","<em>Overloaded.</em>","Let AI take the night shift and the first touch."),
         ("A","RockstarAI BDC","Your people work <em>the hot ones.</em>","No contract.","Link in bio")],
 caption="Example: 3 BDC reps, 150 appointments = $80 each. Your BDC isn't overpaid, it's overloaded. Link in bio. #cardealer #bdc #automotive"),
dict(day=3, slot=2, brand="dealers", acct="page",
 text="""RockstarAI BDC works the leads your team can't get to.

First touch in seconds. Follow-up for days. Appointment set, then handed to a human.

Your BDC stops chasing cold leads and starts closing warm ones.

No contract. Priced to your store's lead volume. See it in the first comment.""",
 slides=[("S","RockstarAI BDC","The leads your team <em>can't get to.</em>",""),
         ("C","First touch in seconds","Then follow-up <em>for days.</em>",[("me","Hi Chris! Still looking at the Silverado? We have two in stock."),("them","Yeah, what's the payment on the LT?"),("me","Let's run it together. Saturday at 10 or 2?")],""),
         ("S","Then","Handed to a <em>human.</em>","Your BDC closes warm leads, not cold ones."),
         ("A","AIforDealers.com","No contract. <em>Priced to your volume.</em>","","Link in bio")],
 caption="First touch in seconds, follow-up for days, then handed to a human. RockstarAI BDC, no contract. Link in bio. #cardealer #bdc #ai"),
dict(day=3, slot=3, brand="powersports", acct="personal",
 text="""The base price is the bait.

Then come the add-ons. Texting? Extra. Chat? Extra. Reviews? Extra. More users? Extra.

Here's an example: a $400 "starting at" plan becomes $1,100 once you add what you actually need.

Ask every vendor for the all-in price, for your store, in writing. If they won't give it, that's your answer.""",
 slides=[("N","Starting at","$400","Sounds reasonable."),
         ("R","Then the add-ons","The <em>real</em> bill.",[("Base plan","$400"),("Texting","+$250"),("Chat","+$200"),("Extra users","+$250")],("All in","$1,100"),"Example math."),
         ("S","Ask for it","The all-in price. <em>In writing.</em>",""),
         ("A","AIforPowersports.com","One price. <em>No contract.</em>","Priced to your store and lead volume.","Link in bio")],
 caption="The base price is the bait. Example: $400 starting at becomes $1,100 all in. Ask for it in writing. Link in bio. #powersports #motorcycledealer #dealership"),
dict(day=3, slot=3, brand="powersports", acct="page",
 text="""RockstarAI Call Coach for powersports dealers.

Every sales call scored. Every rep gets a coaching note. The GM gets a morning summary.

Find out which rep turns "just looking" into a test ride, and which one lets it hang up.

Comment COACH and we'll send you a free month.""",
 slides=[("S","RockstarAI Call Coach","Who turns \"just looking\" into <em>a test ride?</em>",""),
         ("R","Every call gets","Scored. <em>Coached.</em>",[("Call score","Every call"),("Coaching note","Every rep"),("Morning summary","The GM")],("Guesswork","Gone"),""),
         ("S","Now you know","Who closes. <em>Who lets it hang up.</em>",""),
         ("A","RockstarAI Call Coach","Comment <em>COACH</em>","Get one month free.","Comment COACH")],
 caption="Find out which rep turns just looking into a test ride. Powersports dealers: comment COACH for a free month of Call Coach. #powersports #salestraining #motorcycle"),
# ---------------- FRI 12/18 ----------------
dict(day=4, slot=1, brand="dealers", acct="personal",
 text="""Your cheap after-hours setup might be costing you a car a week.

Leads that come in after close and wait 12 hours go cold. You know this.

Say that's 4 leads a week and you'd close one of them if you answered fast. That's about 50 cars a year. (Example math.)

"We'll get to them in the morning" is the most expensive sentence in the building.""",
 slides=[("S","For car dealers","\"We'll get to them <em>in the morning.\"</em>",""),
         ("R","Example math","What that <em>costs.</em>",[("After-hours leads/week","4"),("You'd close if fast","1"),("Weeks a year","52")],("Cars a year","~50"),"Example math. Use your own numbers."),
         ("S","The most expensive sentence","In the <em>building.</em>",""),
         ("A","RockstarAI for dealers","Answer them <em>tonight.</em>","No contract.","Link in bio")],
 caption="We'll get to them in the morning is the most expensive sentence in the building. Example math inside. Link in bio. #cardealer #dealershiplife #automotive"),
dict(day=4, slot=1, brand="dealers", acct="page",
 text="""Rockstar Deal Desk for car dealers.

Payment, sales tax by the customer's ZIP code, and a clean quote in under a minute.

Built by us, for dealers. White-label ready. No contract, like everything else we make.

See it in the first comment.""",
 slides=[("S","Rockstar Deal Desk","A clean quote in <em>under a minute.</em>",""),
         ("R","On every quote","Every number. <em>Right.</em>",[("Payment","Instant"),("Sales tax","By ZIP"),("Your branding","Yes")],("Contract","None"),""),
         ("S","Built for","Desk managers who <em>hate waiting.</em>",""),
         ("A","AIforDealers.com","See the <em>Deal Desk.</em>","No contract.","Link in bio")],
 caption="Payment and sales tax by ZIP in under a minute. Rockstar Deal Desk for car dealers, no contract. Link in bio. #cardealer #automotive #dealership"),
dict(day=4, slot=2, brand="powersports", acct="personal",
 text="""One missed boat lead can cost more than a year of software.

Example: a $40,000 boat. One buyer a month who called, didn't get an answer and bought elsewhere.

That's not a software cost question anymore. That's a "how many boats did we hand away" question.

Price your tools against the deals they save, not against each other.""",
 slides=[("N","Example boat","$40,000","One buyer who called and didn't get an answer."),
         ("S","Now the question is","How many boats <em>did we hand away?</em>",""),
         ("S","Price your tools","Against the <em>deals they save.</em>","Not against each other."),
         ("A","AIforPowersports.com","Answer <em>every</em> buyer.","No contract.","Link in bio")],
 caption="One missed boat lead can cost more than a year of software. Price your tools against the deals they save. Link in bio. #boatdealer #marine #powersports"),
dict(day=4, slot=2, brand="powersports", acct="page",
 text="""A rider texts at 9:30 PM: "What's the out-the-door on the 2027 Ranger?"

RockstarAI answers right away, gets their name and ZIP, and books a time to come in.

Your sales team sees the whole conversation in the CRM in the morning.

No contract. Link in the first comment.""",
 slides=[("S","9:30 PM","A rider <em>texts.</em>","Your store closed at 6."),
         ("C","RockstarAI answers","Right <em>away.</em>",[("them","What's out the door on the 2027 Ranger?"),("me","Happy to work it up! What ZIP are you in?"),("them","37201"),("me","Got it. Can you come in Saturday at 10 to go over it?")],""),
         ("S","In the morning","Your team sees <em>everything.</em>","The whole conversation is in the CRM."),
         ("A","AIforPowersports.com","No contract. <em>Every text answered.</em>","","Link in bio")],
 caption="Rider texts at 9:30 PM, RockstarAI answers and books the visit. No contract. Link in bio. #powersports #utv #ai"),
dict(day=4, slot=3, brand="texting", acct="personal",
 text="""Stop paying for features built for a 50-person sales team.

Pipelines. Forecasting. Territory management. Twelve dashboards.

You have 3 employees and a coffee shop.

You need to know who your customers are, send them a reason to come back, and see who did.

Buy the tool for the business you have.""",
 slides=[("S","For small businesses","Features built for <em>a 50-person sales team.</em>",""),
         ("S","You have","3 employees and <em>a coffee shop.</em>",""),
         ("R","What you need","Just <em>three things.</em>",[("Know your customers","Yes"),("Give them a reason","Yes"),("See who came back","Yes")],("Twelve dashboards","No"),""),
         ("A","RockstarTexting.app","Built for <em>the business you have.</em>","No contract.","Link in bio")],
 caption="Stop paying for features built for a 50-person sales team. Buy the tool for the business you have. Link in bio. #smallbusiness #coffeeshop #entrepreneur"),
dict(day=4, slot=3, brand="texting", acct="page",
 text="""Tags and lists in Rockstar Texting.

Tag your regulars. Tag the first-timers. Tag the ones who haven't been in for 60 days.

Then send each group the offer that fits.

Regulars get the VIP preview. First-timers get a "come back" coupon. The quiet ones get a "we miss you."

Link in the first comment.""",
 slides=[("S","Tags and lists","The right offer to <em>the right people.</em>",""),
         ("R","Example tags","Three groups. <em>Three offers.</em>",[("Regulars","VIP preview"),("First-timers","Come-back coupon"),("Quiet 60 days","We miss you")],("Blast everyone the same","Never"),""),
         ("C","We miss you","Brings them <em>back.</em>",[("me","Hey Tony, it's been a minute! Here's $5 off your next visit 😊"),("them","Ha, you caught me. See you Saturday")],""),
         ("A","RockstarTexting.app","Send <em>smarter.</em>","No contract.","Link in bio")],
 caption="Tag your regulars, first-timers and quiet ones, then send each the offer that fits. Rockstar Texting. Link in bio. #smallbusiness #textmarketing #customerloyalty"),
# ---------------- SAT 12/19 ----------------
dict(day=5, slot=1, brand="texting", acct="personal",
 text="""Postcards vs. texts. Quick math.

Say a postcard costs you about 70 cents to print and mail. 500 customers is $350, and you hope they don't toss it.

A text lands on the phone they're holding right now. (Example math. Check your own costs.)

I'm not saying never mail anything. I'm saying know what you pay per customer reached.""",
 slides=[("R","Example math","Postcards, <em>per customer.</em>",[("Print and mail","~$0.70 each"),("Customers","500")],("Total","~$350"),"Example math. Check your own costs."),
         ("S","And then","You hope they <em>don't toss it.</em>",""),
         ("S","A text","Lands on the phone <em>they're holding.</em>",""),
         ("A","RockstarTexting.app","Know your cost <em>per customer.</em>","No contract.","Link in bio")],
 caption="Postcards vs. texts: know what you pay per customer reached. Example math inside. Link in bio. #smallbusiness #marketing #textmarketing"),
dict(day=5, slot=1, brand="texting", acct="page",
 text="""Holiday week checklist for small businesses, by text:

1. Text your hours for Christmas week
2. Send a thank-you to your regulars
3. Schedule a New Year's offer now, so it goes out while you're off

Three texts. Ten minutes. Rockstar Texting does the sending.

Link in the first comment.""",
 slides=[("S","Holiday week","3 texts. <em>10 minutes.</em>",""),
         ("C","Text 1: your hours","No more <em>\"are you open?\"</em>",[("me","Holiday hours: closed the 25th, open 10-4 the 26th. Merry Christmas! 🎄"),("them","Thanks for the heads up!")],""),
         ("R","The checklist","Done <em>before you're off.</em>",[("Holiday hours","Text"),("Thank your regulars","Text"),("New Year's offer","Schedule")],("Time","10 min"),""),
         ("A","RockstarTexting.app","Set it <em>before the holidays.</em>","No contract.","Link in bio")],
 caption="Holiday week checklist: text your hours, thank your regulars, schedule a New Year's offer. 10 minutes. Link in bio. #smallbusiness #holidays #textmarketing"),
dict(day=5, slot=2, brand="dealers", acct="personal",
 text="""Here's the math nobody wants to do in December.

Make a list of every tool your store pays for. Next to each one:
- Monthly cost
- Who logged in this month
- One deal it helped close

Anything with no logins and no deals is a donation.

Do it before the renewals hit in January. It takes an hour and it might be the best hour of your year.""",
 slides=[("S","December homework","The math <em>nobody wants to do.</em>",""),
         ("R","For every tool","Write <em>three things.</em>",[("Monthly cost","$"),("Who logged in","Names"),("One deal it helped close","Which?")],("No logins, no deals","Cancel"),""),
         ("S","Do it before","The renewals hit <em>in January.</em>",""),
         ("A","RockstarAI for dealers","Pay for what <em>earns.</em>","No contract.","Link in bio")],
 caption="December homework for dealers: list every tool, who logged in, and one deal it closed. No logins, no deals, cancel. Link in bio. #cardealer #dealership #automotive"),
dict(day=5, slot=2, brand="dealers", acct="page",
 text="""Free AI audit for car dealers, before your renewals hit.

Rex, our AI, looks at:
1. How fast your store answers a new lead
2. What happens to calls after close
3. Where AI would save your team the most time

About 10 minutes. No contract to sign at the end.

Start it from the first comment.""",
 slides=[("S","Before your renewals hit","Get a <em>free AI audit.</em>",""),
         ("R","Rex checks","3 things. <em>10 minutes.</em>",[("Lead response time","Checked"),("After-close calls","Checked"),("Time AI saves","Checked")],("Cost","$0"),""),
         ("S","Then you decide","With <em>real numbers.</em>","Not a sales pitch."),
         ("A","aiaudit.rockstarinfo.com","Get your <em>free</em> audit.","Built for car and powersports dealers.","Link in bio")],
 caption="Free AI audit for car dealers before your renewals hit. About 10 minutes, no contract. Link in bio. #cardealer #ai #dealership"),
dict(day=5, slot=3, brand="powersports", acct="personal",
 text="""You pay for 12 months. You sell hard for 7.

Most powersports stores live and die by the season. Your software bill doesn't care.

Ask for pricing that follows your lead volume. Busy months cost more. Slow months cost less.

If your vendor says that's not possible, ask them why your January bill looks like your May bill.""",
 slides=[("S","For powersports dealers","You pay for <em>12 months.</em>","You sell hard for 7."),
         ("S","Your season","Goes up and down. <em>Your bill doesn't.</em>",""),
         ("S","Ask your vendor","Why does January look <em>like May?</em>",""),
         ("A","AIforPowersports.com","Priced to <em>your lead volume.</em>","No contract.","Link in bio")],
 caption="You pay for 12 months and sell hard for 7. Your bill should follow your season. Link in bio. #powersports #motorcycle #dealership"),
dict(day=5, slot=3, brand="powersports", acct="page",
 text="""Free AI audit tip: 3 numbers every powersports GM should know before renewing anything:

1. Cost per lead, by source
2. How fast you answer a new lead
3. What percent of calls go to voicemail

If you don't know these, you can't tell if your tools are working.

Rex, our free AI audit, helps you find them. Link in the first comment.""",
 slides=[("S","Before you renew","3 numbers <em>every GM should know.</em>",""),
         ("R","Know these","Or you're <em>guessing.</em>",[("Cost per lead","By source"),("Lead response time","Minutes?"),("Calls to voicemail","%")],("Don't know them?","Find out"),""),
         ("S","Without them","You can't tell if your tools <em>are working.</em>",""),
         ("A","aiaudit.rockstarinfo.com","Find your <em>numbers.</em>","Free AI audit. About 10 minutes.","Link in bio")],
 caption="3 numbers every powersports GM should know before renewing anything. Find yours with a free AI audit. Link in bio. #powersports #dealership #ai"),
]
