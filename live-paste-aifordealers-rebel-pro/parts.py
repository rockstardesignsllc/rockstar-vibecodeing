from chrome import *

TEXTDEMO = 'https://aifordealers.com/rockstar-ai-text-message-demo#instant-demo-form'
TEL = 'tel:18665213366'
COMPARE = 'https://aifordealers.com/automotive-ai-comparison-page'
FAQ_URL = 'https://aifordealers.com/dealership-ai-faq'
CALLCOACH = 'https://aifordealers.com/automotive-call-coaching'

def audit_btn(cls='rs-btn rs-btn--red rs-arrow', label='Free Instant AI Audit'):
    return '<a class="' + cls + '" data-rs-cta="audit" href="' + AUDIT + '" target="_blank" rel="noopener">' + label + '</a>'

def meet_btn(cls='rs-btn rs-btn--ghost'):
    return '<a class="' + cls + '" data-rs-cta="meeting" href="' + BOOK + '" target="_blank" rel="noopener">Book a Meeting</a>'

def link_btn(href, label, cls='rs-btn rs-btn--ghost'):
    return '<a class="' + cls + '" href="' + href + '">' + label + '</a>'

def poster_chat(top_l, top_r, bubbles, big, big_small, tag, bar_r='Text Message', foot='RockstarAI'):
    b = ''.join('\n          <div class="rs-bub rs-bub--' + who + '">' + t + '</div>' for who, t in bubbles)
    foot_html = ''
    if big or tag:
        foot_html = '\n        <div class="rs-pcard__foot">' + (('\n          <div class="rs-big">' + big + '<small>' + big_small + '</small></div>') if big else '') + (('\n          <span class="rs-tag">' + tag + '</span>') if tag else '') + '\n        </div>'
    return ('    <div class="rs-poster rs-stripes-red" aria-hidden="true">\n'
            '      <div class="rs-poster__bar"><span>Your Dealership</span><span>' + bar_r + '</span></div>\n'
            '      <div class="rs-pcard">\n'
            '        <div class="rs-pcard__top"><span>' + top_l + '</span><span>' + top_r + '</span></div>\n'
            '        <div class="rs-chat">' + b + '\n        </div>' + foot_html + '\n'
            '      </div>\n' + poster_foot(foot) + '    </div>')

def poster_call(status, who, time, note, tag, foot):
    return ('    <div class="rs-poster rs-stripes-red" aria-hidden="true">\n'
            '      <div class="rs-poster__bar"><span>Your Dealership</span><span>Phone</span></div>\n'
            '      <div class="rs-pcard rs-callcard">\n'
            '        <div class="rs-pcard__top"><span>' + status + '</span><span>Live</span></div>\n'
            '        <div class="rs-callcard__who">' + who + '</div>\n'
            '        <div class="rs-callcard__time">' + time + '</div>\n'
            '        <div class="rs-wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>\n'
            '        <div class="rs-callcard__note">' + note + '</div>\n'
            '        <div class="rs-pcard__foot"><span class="rs-tag">' + tag + '</span></div>\n'
            '      </div>\n' + poster_foot(foot) + '    </div>')

def tool_hero(stamp, h1, sub, third_btn, chips, visual):
    return ('\n<header class="rs-shero rs-stripes-ink">\n  <div class="rs-wrap">\n    <div>\n'
            '      <div class="rs-stamp rs-stamp--cream">' + stamp + '</div>\n'
            '      <h1 class="rs-d">' + h1 + '</h1>\n'
            '      <p class="rs-lead">' + sub + '</p>\n'
            '      <div class="rs-btns">\n        ' + audit_btn() + '\n        ' + meet_btn() + '\n        ' + third_btn + '\n      </div>\n'
            '      <div class="rs-creds">' + ''.join('<span>' + c + '</span>' for c in chips) + '</div>\n'
            '    </div>\n' + visual + '\n  </div>\n</header>\n')

def single_hero(stamp, h1, sub, btns, extra=''):
    return ('\n<header class="rs-shero rs-shero--single rs-stripes-ink">\n  <div class="rs-wrap">\n    <div>\n'
            + extra +
            '      <div class="rs-stamp rs-stamp--cream">' + stamp + '</div>\n'
            '      <h1 class="rs-d">' + h1 + '</h1>\n'
            '      <p class="rs-lead">' + sub + '</p>\n'
            '      <div class="rs-btns">\n        ' + '\n        '.join(btns) + '\n      </div>\n'
            '    </div>\n  </div>\n</header>\n')

def head_block(eyebrow, h2, p=None, center=False):
    return ('    <div class="rs-sec-head' + (' rs-sec-head--center' if center else '') + '">\n      <span class="rs-eyebrow">' + eyebrow + '</span>\n      <h2 class="rs-d">' + h2 + '</h2>\n'
            + (('      <p>' + p + '</p>\n') if p else '') + '    </div>\n')

def steps3(items, icons=False):
    ic = ['#rs-i-inbox', '#rs-i-bolt', '#rs-i-target']
    out = '    <div class="rs-steps">\n'
    for i, (h, p) in enumerate(items):
        out += '      <div class="rs-step"><span class="rs-step__num">0' + str(i + 1) + '</span>'
        if icons:
            out += '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="' + ic[i % 3] + '"/></svg>'
        out += '<h3 class="rs-d">' + h + '</h3><p>' + p + '</p></div>\n'
    return out + '    </div>\n'

def boxes(items, grid='rs-grid3', numbered=True):
    out = '    <div class="' + grid + '">\n'
    for i, it in enumerate(items):
        num = it[0] if len(it) == 3 else ('0' + str(i + 1) if i < 9 else str(i + 1))
        h, p = it[-2], it[-1]
        out += '      <div class="rs-box"><span class="rs-box__num rs-box__num--red">' + num + '</span><h3 class="rs-d">' + h + '</h3><p>' + p + '</p></div>\n'
    return out + '    </div>\n'

def section(bg, inner, extra_cls=''):
    return '\n<section class="rs-sec ' + bg + extra_cls + '">\n  <div class="rs-wrap">\n' + inner + '  </div>\n</section>\n'

def problem(h2, p, items):
    return section('rs-paper', head_block('The problem', h2, p) + steps3(items))

def two_stores(eyebrow, h2, win_title, win_res, win, lose_res, lose):
    def col(cls, title, badge, bcls, res, rows):
        s = '      <div class="rs-vs__col ' + cls + '">\n        <div class="rs-vs__top"><h3 class="rs-d">' + title + '</h3><span class="rs-badge ' + bcls + '">' + badge + '</span></div>\n        <div class="rs-vs__result">' + res + '</div>\n        <ol class="rs-clock">\n'
        for t, txt in rows:
            s += '          <li><b>' + t + '</b><div>' + txt + '</div></li>\n'
        return s + '        </ol>\n      </div>\n'
    inner = head_block(eyebrow, h2) + '    <div class="rs-vs">\n' + col('rs-vs__col--win', win_title, 'Won', 'rs-badge--red', win_res, win) + col('rs-vs__col--lose', 'Without it', 'Lost', 'rs-badge--gray', lose_res, lose) + '    </div>\n'
    return section('rs-cream', inner)

PROOF = '''
<section class="rs-proof" aria-label="Results from RockstarAI clients">
  <div class="rs-wrap">
    <div class="rs-stat"><b>48%</b><span>Sales increase</span></div>
    <div class="rs-stat"><b>3.4x</b><span>More booked test drives</span></div>
    <div class="rs-stat"><b>12s</b><span>Average response</span></div>
    <div class="rs-stat"><b>90+</b><span>Businesses served</span></div>
  </div>
</section>
'''

def how(items):
    return section('rs-cream', head_block('How it works', 'Live in 14 days. <span class="rs-red">Built around your store.</span>') + steps3(items, icons=True))

def faq(title, items, bg='rs-paper', eyebrow='Straight answers'):
    s = head_block(eyebrow, title) + '    <div class="rs-faq">\n'
    for q, a in items:
        s += '      <details><summary>' + q + '</summary><p>' + a + '</p></details>\n'
    return section(bg, s + '    </div>\n')

TOOLS = {
 'sales': ('SALES', 'RockstarAI Sales', 'https://aifordealers.com/rockstarai-sales', 'Answers inventory, trade and payment questions and books test drives.', 'See RockstarAI Sales'),
 'bdc': ('BDC', 'RockstarAI BDC', 'https://aifordealers.com/rockstarai-bdc', 'Works every internet inquiry in 12 seconds and follows up until they show.', 'See RockstarAI BDC'),
 'service': ('SERVICE', 'RockstarAI Service', 'https://aifordealers.com/rockstarai-service', 'Books, confirms and reminds so your service drive stays full.', 'See RockstarAI Service'),
 'reception': ('RECEPTION', 'RockstarAI Reception', 'https://aifordealers.com/rockstarai-reception', 'Answers every call and routes it to the right person, day or night.', 'See RockstarAI Reception'),
 'calc': ('CALCULATOR', 'Customer Engagement Calculator', CALC, 'Buyers set their own payment, down payment and term before they walk in.', 'Try the Calculator'),
}

def crosssell(keys):
    s = head_block('Build your AI workforce', 'Start here. <span class="rs-red">Add the rest when you\'re ready.</span>') + '    <div class="rs-grid4">\n'
    for k in keys:
        n, t, h, p, m = TOOLS[k]
        s += '      <a class="rs-box" href="' + h + '"><span class="rs-box__num rs-box__num--red">' + n + '</span><h3 class="rs-d">' + t + '</h3><p>' + p + '</p><span class="rs-more">' + m + '</span></a>\n'
    return section('rs-cream', s + '    </div>\n')

def cta(eyebrow, h2, p, btns):
    return ('\n<section class="rs-cta rs-stripes-red">\n  <div class="rs-wrap">\n    <span class="rs-eyebrow">' + eyebrow + '</span>\n    <h2 class="rs-d">' + h2 + '</h2>\n    <p>' + p + '</p>\n'
            '    <div class="rs-btns">\n      ' + '\n      '.join(btns) + '\n    </div>\n  </div>\n</section>\n')

CTA_AUDIT_MEET = [audit_btn('rs-btn rs-btn--cream rs-arrow'), meet_btn('rs-btn rs-btn--ink')]
