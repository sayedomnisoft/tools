#!/usr/bin/env python3
"""Builds gst-registration-calculator-singapore.html (28 Dec 2026). Facts: growth2026/data_gst_2027/FACTS.md (IRAS pages read 28 Dec 2026, texts in raw/).
Looks: jan2027.css (shared parts) + gstreg.css, script gstreg.js (?v=V: raise V when css or js change). Then: node render_gstreg.cjs, node test_gstreg.cjs, look, deploy.sh.
EVERY JANUARY: YEARS (first one = the year that just ended), DESC, the sub line, FAQ 2, the table of examples. The dates themselves are calculated."""
import calendar, datetime as dt, html, json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); E, V = html.escape, '1228a'
ACC, ACC_H, FN = '2026-12-28', '28 December 2026', 'gst-registration-calculator-singapore'; URL = f'https://tools.gantry.work/{FN}.html'
YEARS = [2026, 2025, 2024]; Y = YEARS[0]; LINE = 1000000
D = dt.date
def two_months(d):
    m = d.month + 1; y, m = d.year + m // 12, m % 12 + 1; return D(y, m, min(d.day, calendar.monthrange(y, m)[1]))
ahead = lambda d: (d + dt.timedelta(30), two_months(d)); back = lambda y: (D(y + 1, 1, 30), D(y + 1, 3, 1))
# IRAS's own examples
for a, b, c in ((D(2025, 7, 1), D(2025, 7, 31), D(2025, 9, 1)), (D(2025, 9, 2), D(2025, 10, 2), D(2025, 11, 2)), (D(2026, 1, 15), D(2026, 2, 14), D(2026, 3, 15)), (D(2025, 12, 31), D(2026, 1, 30), D(2026, 2, 28)), (D(2027, 12, 31), D(2028, 1, 30), D(2028, 2, 29))): assert ahead(a) == (b, c), a
assert back(2025) == (D(2026, 1, 30), D(2026, 3, 1))
full = lambda d: f'{d:%A} {d.day} {d:%B} {d.year}'; day = lambda d: f'{d.day} {d:%B} {d.year}'; S = lambda v: f'S${v:,.0f}'
AP, ST = back(Y); assert full(AP) == 'Saturday 30 January 2027' and full(ST) == 'Monday 1 March 2027'
I = 'https://www.iras.gov.sg/taxes/goods-services-tax-(gst)/'; R = I + 'gst-registration-deregistration/'
SRC = {'need': (R + 'do-i-need-to-register-for-gst', 'IRAS, Do I need to register for GST'), 'apply': (R + 'applying-for-gst-registration', 'IRAS, Applying for GST registration'), 'vol': (R + 'factors-to-consider-before-registering-voluntarily-for-gst', 'IRAS, Factors to consider before registering voluntarily'),
 'exe': (R + 'applying-for-exemption-from-gst-registration', 'IRAS, Exemption from GST registration'), 'exs': (I + 'charging-gst-(output-tax)/when-is-gst-not-charged/supplies-exempt-from-gst', 'IRAS, Supplies exempt from GST'), 'oos': (I + 'charging-gst-(output-tax)/when-is-gst-not-charged/out-of-scope-supplies', 'IRAS, Out-of-scope supplies'),
 'resp': (I + 'basics-of-gst/responsibilities-of-a-gst-registered-business', 'IRAS, Responsibilities of a GST-registered business'), 'pre': (I + 'claiming-gst-(input-tax)/claiming-gst-incurred-before-gst-registration-incorporation', 'IRAS, GST paid before registration'), 'inv': (I + 'gst-invoicenow-requirement', 'IRAS, GST InvoiceNow Requirement'),
 'act': ('https://sso.agc.gov.sg/Act/GSTA1993?ProvIds=P13-#pr17-', 'GST Act 1993, section 17(2)'),
 'act2': ('https://sso.agc.gov.sg/Act/GSTA1993?ProvIds=P13-#pr11A-', 'GST Act 1993, section 11A(2)'), 'tos': ('https://www.iras.gov.sg/media/docs/default-source/e-tax/etaxguide_gst_time-of-supply-rules_second-editionae8d.pdf', 'IRAS, GST: Time of Supply Rules'), 'gen': ('https://www.iras.gov.sg/media/docs/default-source/e-tax/etaxguide_gst_gst-general-guide-for-businesses%281%29.pdf', 'IRAS, GST: General Guide for Businesses'), 'chk': ('https://www.iras.gov.sg/docs/default-source/uploadedfiles/pdf/document-checklist.pdf', 'IRAS, document checklist')}
L = lambda k, t=None: f'<a href="{SRC[k][0]}" target="_blank" rel="noopener">{t or SRC[k][1]}</a>'
# ---- first view of the tool: the same example as in the article (Pasir Lane Provisions, made up) ----
S0, X0, F0 = 1138000, 53000, 950000; T0 = S0 - X0; SC = max(1250000, 1.08 * T0, 1.08 * F0); pc = lambda v: f'{100 * v / SC:.2f}%'
def bar(i, name, v, soft=''):
    o = v - LINE; w = f'{S(o)} over the line' if o > 0 else 'exactly on the line' if o == 0 else f'{S(-o)} below'
    return f'<div class="gr-b{soft}" data-b="{i}"><p><span>{name}</span><b>{S(v)}</b><em{" class=x" if o > 0 else ""}>{w}</em></p><div class="gr-t"><i class="u" style="width:{pc(min(v, LINE))}"></i><i class="v" style="width:{pc(max(0, o))}"></i></div></div>'
MON = lambda i, v, extra='': f'<span class="jn-money"><input type="text" id="{i}" inputmode="numeric" autocomplete="off" maxlength="14" value="{v:,}"{extra}></span>'
PROOF = [('c', 'A signed contract'), ('o', 'An accepted quotation or a firm order'), ('m', 'Invoices with a fixed monthly fee'), ('r', 'The past 12 months: close to S$1 million and rising'), ('p', 'A plan, a target or a feeling')]
END = [('', 'No, or not sure'), ('c', 'Yes, our big contract ended'), ('d', 'Yes, we closed shops or part of the business'), ('l', 'Yes, we lost a licence or the right to sell a brand'), ('s', 'Yes, the business is closing down')]
opt = lambda L_: ''.join(f'<option value="{k}">{t}</option>' for k, t in L_)
TOOL = f'''<section class="jn-wide gr-tool" id="calculator" aria-label="GST registration check">
<div class="gr-g"><div class="gr-in jn-tool"><div class="gr-f" role="group" aria-labelledby="grH1"><div class="gr-h"><b>1</b><h2 id="grH1">Look back</h2><select id="grY" aria-label="Which calendar year">{''.join(f'<option>{y}</option>' for y in YEARS)}</select></div>
<label for="grS">All your sales, 1 January to 31 December</label>{MON('grS', S0)}
<label for="grX">Of that, what does not count</label>{MON('grX', X0)}<p class="gr-hint">Homes, loans, goods that never came to Singapore, the old van you sold. <a href="#counts">See the full list</a></p></div>
<div class="gr-f" role="group" aria-labelledby="grH2"><div class="gr-h"><b>2</b><h2 id="grH2">Look ahead</h2></div>
<label for="grF">Sales you expect in the next 12 months, only what counts</label>{MON('grF', F0)}
<div id="grPw" hidden><label for="grP">How do you know?</label><select id="grP">{opt(PROOF)}</select><div id="grDw"><label for="grD">Since when? The day you signed, got the order or did the sum</label><input type="date" id="grD" min="2024-01-01" max="2030-12-31"></div></div>
<div id="grEw"><label for="grE">Did something end, so that you surely stay at S$1 million or less?</label><select id="grE">{opt(END)}</select></div></div></div>
<div class="gr-out"><div class="gr-v y" id="grV"><p aria-live="polite"><strong id="grA">Yes.</strong><span id="grQ">You must register for GST.</span></p><ul class="gr-d" id="grL"><li><span>Apply by</span><b>{AP.day} {AP:%B} {AP.year}</b><i>{AP:%A}</i></li><li><span>GST starts on</span><b>{ST.day} {ST:%B} {ST.year}</b><i>{ST:%A}</i></li></ul></div>
<div class="gr-bars" id="grB" style="--l:{pc(LINE)}"><p class="gr-flag" aria-hidden="true">S$1 million</p>{bar(0, Y, T0)}{bar(1, 'Next 12 months', F0)}</div>
<p class="gr-n" id="grN">Your sales in {Y} are {S(T0 - LINE)} over the line. IRAS takes applications from 1 to 30 January {Y + 1}. Do not charge GST before it starts.</p>
<div class="gr-act"><button class="jn-b m" id="grI" type="button">Put both dates in my calendar</button><button class="jn-b" id="grC" type="button">Copy the result</button><button class="jn-b" id="grW" type="button">Send by WhatsApp</button></div></div></div></section>'''
YES = ['Goods and services you sell in Singapore', 'Exports and services for customers overseas. The GST on them is 0%, but the sales count', 'Rent from a shop, an office or a factory you own', 'In your own name: everything you earn as a sole proprietor, freelancer, agent, hawker or driver, added together']
NO = ['Homes you sell or rent out', 'Interest, loans, shares, currency exchange, life insurance', 'Crypto exchanged for money or for other crypto', 'Investment gold, silver and platinum', 'Goods that go from one foreign country to another and never enter Singapore', 'The old van, machine or office furniture you sell off']
li = lambda L_: ''.join(f'<li>{x}</li>' for x in L_)
EX = [D(2026, 12, 31), D(2027, 1, 15), D(2027, 2, 1), D(2027, 3, 31)]
TAB = '<table class="jn-t gr-x"><thead><tr><th>The day you sign</th><th>Apply by</th><th>GST starts on</th></tr></thead><tbody>' + ''.join(f'<tr><td>{day(d)}</td><td>{day(ahead(d)[0])}</td><td><b>{day(ahead(d)[1])}</b></td></tr>' for d in EX) + '</tbody></table>'
L0 = 90000; owed = lambda v: v * 9 / 109; assert round(owed(L0)) == 7431 and round(200 * 9 / 109, 2) == 16.51 and round(100 - 200 * 9 / 109, 2) == 83.49
FAQ = [('What is the GST registration threshold in Singapore?', 'S$1 million of taxable sales. You must register if you passed it in the last calendar year, or if you can already show that you will pass it in the next 12 months. Exactly S$1 million is not enough, it has to be more.'),
 ('My sales passed S$1 million in 2026. By when must I register?', 'Apply from 1 to 30 January 2027. 30 January is a Saturday, so plan it for the week before. GST starts on 1 March 2027.'),
 ('Is it my financial year or the calendar year?', 'The calendar year, 1 January to 31 December, whatever your financial year is.'),
 ('I passed S$1 million in August. Must I register in August?', 'Only if you can also show that you will pass it in the next 12 months. If not, wait for the end of the year and apply from 1 to 30 January.'),
 ('Do exports count towards the S$1 million?', 'Yes. Exports and international services count, although the GST on them is 0%. If they are more than 90% of your taxable sales and IRAS would have to pay money back to you, you can ask for an exemption from registration.'),
 ('Last year was an exception. Do I still have to register?', 'Not if you are certain to stay at S$1 million or less in the next 12 months for a reason IRAS accepts: a big contract ended, you closed shops or part of the business, you lost a licence or the right to sell a brand, or the business is closing. Keep the papers and a sum for the next 12 months.'),
 ('Some guides say GST starts on the 31st day. Is that right?', 'Not any more. That was the rule for a contract, an order or a forecast dated before 1 July 2025. Since then GST starts two months after that date. You still have to apply within 30 days.'),
 ('When may I start to charge 9% GST?', 'On the date in the letter from IRAS. IRAS says you must not charge or collect GST before that date.'),
 ('How long does IRAS take?', 'IRAS says it processes 60% of the applications within 10 working days and the others within 30 days, once all the papers are there.'),
 ('I delivered in December and sent the invoice in January. Which year is it?', 'The year of the invoice, unless the customer paid earlier. For the S$1 million test a sale belongs to the day you sent the invoice or received the money, whichever came first.'),
 ('What happens if I am late?', 'IRAS registers you from the day you should have been registered, and you pay the GST on all sales since then, even if you never charged it. The fine can be up to S$10,000, plus 10% of the GST due. If you come forward by yourself, IRAS generally waives the fine and the penalty, but not the GST.'),
 ('Can I register for GST below S$1 million?', 'Yes, by choice. You then stay registered for at least 2 years, pay by GIRO, do an online course with a quiz and send your invoice data through InvoiceNow from the first day.'),
 ('Do I need InvoiceNow as soon as I register?', 'If you register by choice, yes, from the first day. If you must register, IRAS starts with applications from 1 April 2028. For somebody who must register in 2027 its guide names no date, so look at your letter or ask IRAS.')]
TITLE = 'GST Registration Calculator Singapore: Must You Register?'; assert len(TITLE) < 60, len(TITLE)
DESC = 'Sales over S$1 million in 2026? Apply by 30 January 2027. Type two numbers and see if you must register for GST, by when, and when GST starts.'; assert len(DESC) <= 155, len(DESC)
H1 = 'Must you register for GST?'; PIC = 'gst-registration-two-tests-singapore'
org = {'@type': 'Organization', 'name': 'The Gantry', 'url': 'https://www.gantry.work'}
LD = {'@context': 'https://schema.org', '@graph': [{'@type': 'Article', 'headline': 'Must you register for GST in Singapore? The two tests and your dates', 'description': DESC, 'url': URL, 'mainEntityOfPage': URL, 'image': [f'https://tools.gantry.work/og/{FN}.jpg', f'https://tools.gantry.work/data/{PIC}.png'], 'datePublished': ACC, 'dateModified': ACC, 'inLanguage': 'en-SG', 'author': org, 'publisher': org, 'about': ['GST registration Singapore', 'GST registration threshold', 'taxable turnover']},
 {'@type': 'WebApplication', 'name': 'GST registration calculator Singapore', 'url': URL + '#calculator', 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Any', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'SGD'}, 'publisher': org},
 {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Free tools', 'item': 'https://tools.gantry.work/'}, {'@type': 'ListItem', 'position': 2, 'name': 'GST registration calculator', 'item': URL}]},
 {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ]}]}
tail = open('data/index.html').read(); GA = re.search(r'<script async src="https://www.googletagmanager.*?<script src="/gantry-ui.js" defer></script>', tail, re.S).group(0); INT = re.search(r'<script>try\{if\(navigator\.webdriver.*?</script>', tail).group(0)
PAGE = f'''<!DOCTYPE html>
<html lang="en-SG">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{E(TITLE)}</title>
<meta name="description" content="{E(DESC)}">
<meta property="og:title" content="{E(TITLE)}">
<meta property="og:description" content="{E(DESC)}">
<meta property="og:type" content="article">
<meta property="og:url" content="{URL}">
<meta property="og:site_name" content="The Gantry">
<meta property="og:image" content="https://tools.gantry.work/og/{FN}.jpg?v={V}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/shared.css">
<link rel="stylesheet" href="/jan2027.css?v=1224a">
<link rel="stylesheet" href="/gstreg.css?v={V}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="{URL}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">
<meta name="author" content="The Gantry">
<meta name="gantry-tool-category" content="guide">
<meta name="gantry-checked" content="{ACC}">
<script type="application/ld+json">
{json.dumps(LD, ensure_ascii=False)}
</script>
{INT}
{GA}
</head>
<body class="gr">
<div class="card pccard">
  <div class="brand"><a href="/index.html">&larr; THE GANTRY &middot; TOOLS</a></div>
  <div class="jn-h1"><h1>{H1}</h1><div class="jn-cal" aria-hidden="true"><i>January 2027</i><b>30</b><span>Saturday</span></div></div>
  <p class="sub">In Singapore you must, if your sales passed S$1 million in the last calendar year, or if you can already show they will in the next 12 months. For 2026 the last day to apply is <b>30 January 2027</b>. Type your two numbers and get your dates.</p>
  <div id="gantry-trust" class="trust"><div class="trust-t">By <b>The Gantry</b>. <span class="tr-chk">Rules checked {ACC_H}.</span></div></div>

  {TOOL}

  <section class="jn-wide gr-cnt" id="counts"><h2>What counts towards the S$1 million</h2>
  <div class="gr-2"><div class="y"><h3>Counts</h3><ul>{li(YES)}</ul></div><div class="n"><h3>Does not count</h3><ul>{li(NO)}</ul></div></div>
  <p class="jn-s">Source: {L('need')}, {L('exs', 'exempt supplies')}, {L('oos', 'out-of-scope supplies')}. Read {ACC_H}.</p></section>

  <section class="jn-text" id="whose"><h2>Whose sales go into the sum</h2>
  <dl class="jn-dl"><div><dt>In your own name</dt><dd>All your sole proprietorships together, plus freelance, commission and driving income. IRAS&#x27;s own example: S$500,000 and S$490,000 from two businesses and S$30,000 from a taxi make S$1,020,000. That is over the line.</dd></div><div><dt>Partnership</dt><dd>All partnerships with exactly the same partners. A business you run with Mary and one you run with John stay apart.</dd></div><div><dt>Company</dt><dd>The company alone, plus any sole proprietorship the company itself owns.</dd></div></dl></section>

  <section class="jn-text" id="december"><h2>Which year does a December sale belong to?</h2>
  <p>The invoice or the money decides, whichever comes first. The day you delivered does not matter.</p>
  <table class="jn-t gr-x"><thead><tr><th>What happened</th><th>It counts for</th></tr></thead><tbody><tr><td>Delivered 29 December, invoice 4 January, paid 3 February</td><td><b>2027</b></td></tr><tr><td>Invoice 30 December, paid 29 January</td><td><b>2026</b></td></tr><tr><td>Down payment 20 December for a job in March</td><td><b>2026</b>, the down payment</td></tr></tbody></table>
  <p class="jn-s">Source: {L('act2')}, {L('tos')}, paragraph 9.3. Read {ACC_H}.</p></section>

  <div class="jn-wide jn-2c"><section class="jn-text" id="contract"><h2>A big contract in your hand?</h2>
  <p>Then the clock starts on the day you sign, not at the end of the year. You have 30 days to apply, and GST starts two months after that day.</p>{TAB}
  <p>Many guides still say GST starts on the 31st day. That was the rule for dates before 1 July 2025.</p>
  <p class="jn-s">Dates worked out with the rule and the examples of {L('need', 'IRAS')}. Read {ACC_H}.</p></section>
  <section class="jn-text" id="late"><h2>Too late? Do this sum first</h2>
  <p>You pay the GST on every sale since the day it should have started, even if you never charged it.</p>
  <div class="jn-tool gr-late"><label for="grO">Your sales since that day</label>{MON('grO', L0)}<p class="gr-ow">GST you owe<b id="grR">{S(owed(L0))}</b></p></div>
  <p>The law treats the price your customer paid as the price with GST inside, so it is 9/109 of your sales (9% GST, since January 2024). Apply now and write that you are late. IRAS then generally waives the fine and the penalty, and you can ask to pay in instalments. Customers who are GST-registered can claim it back, so ask them first if they agree to pay it.</p>
  <p class="jn-s">Source: {L('need', 'IRAS, late notification')}, {L('act')}. Read {ACC_H}.</p></section></div>

  <section class="jn-text" id="after"><h2>From the application to the first day</h2>
  <ol class="gr-ol"><li><b>Collect the papers.</b> Your ACRA profile, lists of your sales and purchases of the last two months with three invoices each, the latest profit and loss account and your rental agreement. IRAS rejects applications with missing papers.</li>
  <li><b>Apply on myTax Portal.</b> A saved draft is deleted after 14 days. IRAS processes 60% of the applications within 10 working days, the others within 30 days. The letter gives you a number and a start date.</li>
  <li><b>Do not add GST yet.</b> Before the start date you must not charge it, even with the letter in your hand.</li>
  <li><b>Send the invoice for finished work before the start date.</b> A job done in February but invoiced in March gets GST. Only a customer who cannot claim it back may ask for relief, and you both sign a form.</li>
  <li><b>Decide on your prices.</b> A job for S$200 becomes S$218. If you keep S$200, S$16.51 of it goes to IRAS.</li>
  <li><b>Change price tags, menu and website for the start date.</b> Prices shown to the public must include GST. The exception is hotels and restaurants with a service charge.</li>
  <li><b>Count your stock the evening before.</b> You may claim the GST you paid on goods you still have, if you hold the tax invoices. Keep the invoices for rent and services of the last 6 months too, part of that GST may be claimed.</li>
  <li><b>Put your GST number on every invoice and receipt.</b> The first return is due one month after the end of your first GST period.</li></ol>
  <p class="jn-s">Source: {L('chk')}, {L('apply')}, {L('gen')} (section 5.2), {L('resp')}, {L('pre')}. Read {ACC_H}. For the sums: <a href="/gst-calculator.html">GST calculator</a>. For the invoice: <a href="/invoice-generator.html">invoice generator</a>.</p></section>

  <section class="jn-wide gr-cnt" id="choice"><h2>Below the line: register anyway?</h2>
  <div class="gr-2"><div class="y"><h3>It helps when</h3><ul><li>Your customers are GST-registered companies. They claim your 9% back.</li><li>You buy a lot with GST. On a purchase of S$109 you get S$9 back.</li><li>You export. You charge 0% and still claim what you paid.</li></ul></div><div class="n"><h3>It hurts when</h3><ul><li>Your customers are private people. Bought for S$100, sold for S$200: your profit falls from S$100 to S$83.49 if you keep the price.</li><li>You have nobody for a tax return every quarter.</li><li>You may stop soon. You must stay registered for at least 2 years.</li></ul></div></div>
  <p class="jn-s">Source: {L('vol')}, {L('resp')}, {L('inv')}. Read {ACC_H}. Registered by choice, you also need InvoiceNow from the first day: <a href="/invoicenow-deadline.html">find your date</a>.</p></section>

  <section class="jn-wide jn-get" id="use"><img src="/data/{PIC}-small.jpg" width="392" height="490" alt="The two GST registration tests on one picture: more than S$1 million of taxable sales in the calendar year 2026, or a contract that takes you over S$1 million in the next 12 months" loading="lazy"><div><h2>One picture for your partner or bookkeeper</h2><p>Both tests and both dates. Send it to the person who does your books. You may use it on your own site with a link to this page.</p><p class="jn-br"><a class="jn-b m" href="/data/{PIC}.png" download data-f="picture">Download the picture</a></p></div></section>

  <section class="jn-text jn-fq"><h2 id="faq">Questions</h2>{''.join(f'<h3>{E(q)}</h3><p>{E(a)}</p>' for q, a in FAQ)}</section>

  <section class="jn-text jn-src"><h2 id="sources">Sources</h2><p style="font:inherit">Every rule comes from the pages of IRAS, read on {ACC_H}. IRAS also has its own GST Registration Calculator, a spreadsheet, on the first page of this list.</p><ul><li>{L('need')}</li><li>{L('apply')}</li><li>{L('vol')}</li><li>{L('exe')}</li><li>{L('exs')}, {L('oos')}</li><li>{L('resp')}, {L('pre')}</li><li>{L('inv')}</li><li>{L('chk')}</li><li>{L('gen')}, {L('tos')}</li><li>{L('act')}, {L('act2', 'section 11A(2)')}</li></ul>
  <p style="font:inherit">This page is a calculation aid. It is not legal or tax advice, and IRAS has not checked or endorsed it. For your own case the decision of IRAS counts.</p></section>

  <div class="related"><h2>Related free tools</h2><ul><li><a href="/gst-calculator.html"><b>GST calculator</b> add 9% or take it out, with service charge</a></li><li><a href="/invoicenow-deadline.html"><b>InvoiceNow deadline</b> your start date for sending invoice data to IRAS</a></li><li><a href="/singapore-business-deadlines-2027.html"><b>Business deadlines 2027</b> every GST, CPF, ACRA and IRAS date</a></li><li><a href="/invoicenow-providers.html"><b>InvoiceNow provider list</b> is your software on it?</a></li></ul></div>
  <p class="src">Published by The Gantry. <a href="/about-sayed.html">Who checks these figures</a>.</p>
  <div class="footer" id="baseFooter"><a href="/index.html">All free tools</a> &middot; <a href="https://www.gantry.work">The Gantry</a></div>
</div>
<script src="/gstreg.js?v={V}" defer></script>
</body>
</html>
'''
for ch in '\u2014\u2013': assert ch not in PAGE, 'long dash near ' + PAGE[PAGE.index(ch) - 60:PAGE.index(ch) + 20]
assert not re.search(r'omnisoft|odoo', PAGE, re.I); open(f'{FN}.html', 'w').write(PAGE); os.makedirs('og/_src', exist_ok=True)
json.dump({'ex': [[str(d), str(ahead(d)[0]), str(ahead(d)[1])] for d in [D(2024, 1, 31) + dt.timedelta(k * 11) for k in range(170)]], 'owed': [[v, round(owed(v))] for v in (0, 109, 90000, 123456, 1000000)], 'apply': full(AP), 'start': full(ST), 'acc': ACC_H}, open('og/_src/gstreg_parts.json', 'w'))
print('ok', len(PAGE), 'title', len(TITLE), 'description', len(DESC))
