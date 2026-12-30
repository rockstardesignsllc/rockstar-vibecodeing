#!/usr/bin/env python3
from chrome import *
"""Build all 13 aifordealers.com Rebel Pro paste files, with each page's existing JSON-LD kept and fixed."""
import os, re, json, glob
from home_body import HOME
from build_home_sales import SALES
from tools_body import BDC, SERVICE, RECEPTION
from tech_body import TECH
from info_body import PRICING, GUIDE, RESULTS
from faq_vs_body import FAQ, IMPEL, NUMA, STELLA

HERE = os.path.dirname(os.path.abspath(__file__))
SCHEMA = '/workspace/aifordealers-redesign/schema'
SCHEMA_OUT = os.path.join(HERE, 'schema')
os.makedirs(SCHEMA_OUT, exist_ok=True)

FIXES = [
    ('answer leads, handle phone calls', 'answer inquiries, handle phone calls'),
    ('conversations, and leads remain', 'conversations, and customer data remain'),
    ('AI BDC (internet lead follow-up)', 'AI BDC (internet inquiry follow-up)'),
    ('How fast does it respond to internet leads?', 'How fast does it respond to internet inquiries?'),
    ('within seconds of a new lead arriving', 'within seconds of a new inquiry arriving'),
    ('submit a test lead at', 'submit a test inquiry at'),
    ('evaluating AI for lead response', 'evaluating AI for inquiry response'),
    ('RockstarAI covers lead response', 'RockstarAI covers response speed'),
    ('for dealership lead response', 'for dealership inquiry response'),
    ('answers every call, text and web lead in 12 seconds', 'answers every call, text and web inquiry in 12 seconds'),
    ('responds to every internet lead in seconds', 'responds to every internet inquiry in seconds'),
    ('every lead gets answered in seconds instead of hours', 'every inquiry gets answered in seconds instead of hours'),
    ('conversations and leads are your dealership', 'conversations and customer data are your dealership'),
    ('working every lead around the clock', 'working every inquiry around the clock'),
    ('Which lead sources does it work with?', 'Which inquiry sources does it work with?'),
    ('Facebook leads and more', 'Facebook inquiries and more'),
    ('until the lead books, answers or opts out', 'until the shopper books, answers or opts out'),
]

PAGES = [
    ('home', 'Homepage', HOME),
    ('rockstarai-sales', 'RockstarAI Sales', SALES),
    ('rockstarai-bdc', 'RockstarAI BDC', BDC),
    ('rockstarai-service', 'RockstarAI Service', SERVICE),
    ('rockstarai-reception', 'RockstarAI Reception', RECEPTION),
    ('rockstar-tech-page', 'AI Tools', TECH),
    ('pricing', 'Pricing', PRICING),
    ('best-ai-for-car-dealerships', 'Buyer Guide', GUIDE),
    ('dealer-results', 'Dealer Results', RESULTS),
    ('dealership-ai-faq', 'FAQ', FAQ),
    ('rockstarai-vs-impel', 'RockstarAI vs Impel', IMPEL),
    ('rockstarai-vs-numa', 'RockstarAI vs Numa', NUMA),
    ('rockstarai-vs-stella', 'RockstarAI vs STELLA', STELLA),
]

def fix(s):
    for a, b in FIXES:
        s = s.replace(a, b)
    return s

def build():
    for slug, label, body in PAGES:
        blocks = []
        for f in sorted(glob.glob(os.path.join(SCHEMA, slug + '.custom*.json'))):
            fixed = fix(open(f, encoding='utf-8').read())
            json.loads(fixed)
            blocks.append(fixed)
        schema_html = ''.join('\n<script type="application/ld+json">\n' + b + '\n</script>\n' for b in blocks)
        html = HEAD.format(label=label) + body + FOOTER + schema_html
        p = os.path.join(OUT, 'aifordealers-' + slug + '.html')
        open(p, 'w', encoding='utf-8').write(html)
        head_notes = []
        for f in sorted(glob.glob(os.path.join(SCHEMA, slug + '.head*.json'))):
            raw = open(f, encoding='utf-8').read()
            fixed = fix(raw)
            if fixed != raw:
                out = os.path.join(SCHEMA_OUT, os.path.basename(f).replace('.head', '.header-schema'))
                open(out, 'w', encoding='utf-8').write(fixed + '\n')
                head_notes.append(os.path.basename(out))
        left = len(re.findall(r'\bleads?\b', html, re.I))
        print(os.path.basename(p), len(html), 'custom schema', len(blocks), 'lead words', left, 'head schema fixes', head_notes)

if __name__ == '__main__':
    build()
