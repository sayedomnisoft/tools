/* SME Systems Health Check: questions, bands and the written-diagnostic content.
   Shared by /health-check/index.html (the quiz) and /health-check/report.html (the written diagnostic).
   Added 7 Dec 2026. Answers travel in the report link as ten digits (?a=0122101201): the index of the
   answer picked for each question. Nothing personal goes in the link. */

const QUESTIONS = [
  { q: "When a customer order comes in, how many times does the same information get typed into different places?",
    a: ["Once: it flows through automatically", "Twice: usually re-keyed once", "Three times or more"],
    leak: "Every order is re-typed: you're paying salaries for copy-paste." },
  { q: "How do you know today's exact stock level?",
    a: ["It's live in our system", "Someone maintains a spreadsheet", "We check physically or call someone"],
    leak: "Stock truth lives outside your system, so every decision starts with a doubt." },
  { q: "How does reordering from suppliers happen?",
    a: ["Automatic reorder points fire on their own", "Someone notices we're running low", "We often find out at stockout"],
    leak: "Reordering depends on someone noticing. Stockouts are a matter of time." },
  { q: "For one completed job or order, where do its documents live?",
    a: ["One system: everything attached to the job", "Two or three places", "Email, WhatsApp, shared drives, printouts…"],
    leak: "One job's paper trail is scattered: finding anything costs minutes, disputes cost days." },
  { q: "If your most experienced ops person took two weeks of unannounced leave…",
    a: ["The business runs normally", "Things slow down noticeably", "We'd be in serious trouble"],
    leak: "Your process lives in one person's head. That's a dependency, not a system." },
  { q: "After month-end, when do you see an accurate profit figure?",
    a: ["Within a week", "Two to three weeks", "Longer, or honestly, we estimate"],
    leak: "You're steering the business by looking weeks into the past." },
  { q: "Quotation follow-ups happen…",
    a: ["Automatically: tracked with reminders", "When someone remembers", "Mostly they don't"],
    leak: "Quotes die quietly: revenue is leaking at the follow-up stage." },
  { q: "If you run more than one location or entity, how do you see the other site's stock and status?",
    a: ["Live: one system covers both", "Phone calls and messages", "We can't, really", "Single location: not applicable"],
    leak: "Your sites talk by phone call: information crosses the border slower than your goods.",
    scores: [0, 1, 2, 0] },
  { q: "When you need numbers for a decision…",
    a: ["A dashboard: seconds", "Someone builds an Excel over hours or days", "We go with gut feel"],
    leak: "Decisions wait for spreadsheets, or skip the numbers entirely." },
  { q: "How often do data errors (wrong price, duplicate entry, missed order) cost you money?",
    a: ["Rarely", "Every month or so", "Every week, if we're honest"],
    leak: "Manual-entry errors are a recurring invoice you never see itemised." }
];

const BANDS = [
  { min: 0, max: 4, name: "Systems-Ready", hrs: [0, 3],
    verdict: "You're ahead of the pack. Your operation runs on systems, not memory, which means you're one of the few SMEs actually ready to put AI and automation on top. Your next wins are refinement, not rescue.",
    hours: "Teams at this level typically lose <strong>under 3 hours a week</strong> to manual work. Guard it.",
    next: "Nothing here needs a call. The moment to revisit is a second site, a second entity, or a doubling of headcount. Until then, one idea a week is plenty.",
    book: false },
  { min: 5, max: 10, name: "Held Together by Heroes", hrs: [6, 10],
    verdict: "Your business works, because a few good people carry it. The processes run on memory, effort, and WhatsApp. That's fine until a hero resigns, falls sick, or takes leave. The goal now: move what's in heads into systems, one process at a time.",
    hours: "Teams at this level typically lose <strong>6 to 10 hours per person, per week</strong> to re-keying, checking, and chasing.",
    next: "Pick the one leak above that bit you most recently. That is the process to walk through first. Twenty minutes is enough to see whether it is a quick fix or a real project.",
    book: true },
  { min: 11, max: 15, name: "The Spreadsheet Is the Business", hrs: [10, 16],
    verdict: "Right now, your real operating system is a collection of spreadsheets and chat groups, and one or two people who understand them. Growth will multiply the chaos, not the profit. The fix isn't more software; it's one source of truth, starting with your most painful process.",
    hours: "Teams at this level typically lose <strong>10 to 16 hours per person, per week</strong>: more than a full working day.",
    next: "Do not buy anything yet. At this score the mistake is a big system bought in a hurry. Walk one process end to end with someone who has seen this before, and decide from that.",
    book: true },
  { min: 16, max: 20, name: "Running on Luck", hrs: [17, 20],
    verdict: "Honest score, and honestly risky. Almost everything depends on people remembering, noticing, and firefighting. You don't need a transformation project; you need one bounded fix that proves what calm feels like. Start with the process that broke most recently.",
    hours: "Teams at this level typically lose <strong>17+ hours per person, per week</strong>, and the errors cost more than the hours.",
    next: "Start with the process that broke most recently, not the biggest one. Twenty minutes on that single process is the fastest way to find out what calm would cost.",
    book: true }
];

// Short names for the ten questions (used in the Tally summary and the booking notes)
const HC_KEYS = ["Order typing", "Stock level", "Reordering", "Job documents", "Key person away", "Month-end profit", "Quote follow-up", "Other sites", "Numbers for decisions", "Data errors"];

/* ---------- Written diagnostic ---------- */

// Four areas of the business. Each lists the question indexes it is judged on.
const HC_AREAS = [
  { name: "Orders and sales", qs: [0, 6] },
  { name: "Stock and purchasing", qs: [1, 2, 7] },
  { name: "Month-end and numbers", qs: [5, 8, 9] },
  { name: "People and records", qs: [3, 4] }
];

// Which leak to fix first when several score the same. Higher = sooner. Money-losing leaks come first.
const HC_WEIGHT = [9, 7, 6, 1, 4, 8, 5, 3, 2, 10];

// Per question: find[answer index] = what the answer says about the business; cost = what it costs;
// now = a fix this fortnight with no purchase; system = what the lasting fix looks like.
const HC_DIAG = [
  { title: "The same order is typed more than once",
    find: ["Orders flow from quotation to delivery order to invoice without being retyped.",
           "Each order is retyped once somewhere between the quotation and the invoice.",
           "The same order is typed three times or more: quotation, delivery order, invoice."],
    cost: "Every retype is a chance for 300 to become 30. One wrong delivery order means a credit note, a second delivery and an awkward call, and the typing itself is paid for in salaries that grow with sales.",
    now: "For one week, count the orders typed more than once and who types them. Make the quotation the master copy: every later document is copied from it, never retyped from memory or a WhatsApp message.",
    system: "Quotation, delivery order and invoice become three stages of one record, so an order is typed once and every later document is produced from it." },
  { title: "A stock figure nobody fully trusts",
    find: ["Your system shows today's stock, live.",
           "Today's stock lives in a spreadsheet that someone keeps up to date.",
           "To know today's stock, someone walks to the shelf or makes a call."],
    cost: "When the stock figure is doubted, sales over-promise, purchasing over-buys as a safety net, and cash sits on the shelf.",
    now: "Count your 20 best sellers every Friday and compare with the record. If the gap stays under 2% for a month, trust the record for those items. If not, look for the movements nobody writes down: returns, samples, damaged goods.",
    system: "Receipts, deliveries, returns and adjustments post to one stock record as they happen, so sales and purchasing read the same number." },
  { title: "Reordering waits for someone to notice",
    find: ["Reorder points trigger purchases on their own.",
           "Reordering starts when someone notices stock is low.",
           "You often find out you need stock when you run out."],
    cost: "Each stockout is a lost or delayed sale, and the rescue is usually an urgent order at a worse price or dearer freight.",
    now: "Set a minimum level for your top 30 items: average weekly sales times the supplier's lead time in weeks, plus one week of buffer. Check the list every Monday.",
    system: "Minimum levels and lead times sit on each product, and the system proposes the purchase order when stock falls below them." },
  { title: "A job's paperwork is scattered",
    find: ["Each job's documents sit together in one system.",
           "One job's documents are spread across two or three places.",
           "One job's documents are scattered across email, WhatsApp, shared drives and paper."],
    cost: "Finding the signed delivery order or the agreed price takes minutes on a good day, and days during a dispute or an audit.",
    now: "Agree one folder per job with a fixed name (customer plus job or PO number) and one rule: nothing is final until it is in that folder.",
    system: "Quotations, purchase orders, delivery orders, invoices and photos attach to the order or job record itself." },
  { title: "The process lives in one person's head",
    find: ["The business runs normally when your most experienced operations person is away.",
           "Things slow down noticeably when your most experienced operations person is away.",
           "Two weeks without your most experienced operations person would put you in serious trouble."],
    cost: "Leave, illness or a resignation turns into missed orders and wrong prices, and the person carrying it all cannot take a real holiday.",
    now: "Ask that person to record their screen doing their three most common tasks this week, ten minutes each. That is your first procedure manual.",
    system: "The rules they carry (prices, approvals, reorder levels, customer terms) move into the system, so the next person follows the system, not a memory." },
  { title: "Profit is known weeks too late",
    find: ["An accurate profit figure is ready within a week of month-end.",
           "An accurate profit figure takes two to three weeks after month-end.",
           "An accurate profit figure takes more than three weeks, or is estimated."],
    cost: "Pricing, hiring and purchasing decisions are made on numbers a month old, and margin problems show up after the damage is done.",
    now: "Write down every step of your month-end close and who waits for whom. The usual bottlenecks are supplier bills arriving late, stock not costed, and bank lines matched by hand.",
    system: "Sales, purchases, stock and bank feed the ledger as they happen, so month-end becomes a review rather than a rebuild." },
  { title: "Quotations expire without a follow-up",
    find: ["Quotations are tracked with reminders.",
           "Quotations are followed up when someone remembers.",
           "Most quotations are never followed up."],
    cost: "Quotes you have already done the work for expire quietly. That is revenue lost at the cheapest stage to win it.",
    now: "List every quotation from the last 30 days with its value and status, and call the five largest open ones this week.",
    system: "Each quotation has an owner, an expiry date and a follow-up reminder, and the total open value sits in one list." },
  { title: "Sites and entities talk by phone",
    find: ["Your sites or entities run on one system.",
           "You follow your other site or entity through calls and messages.",
           "You cannot really see your other site or entity's stock and status.",
           "You run a single location, so this does not apply."],
    cost: "Stock is bought at one site while it sits at another, transfers go unrecorded, and consolidating the entities is a manual job every month-end.",
    now: "Agree one daily update from each site in a fixed format: stock on hand for the top items and the open orders.",
    system: "Each site and entity is a location or company in one system, with transfers and inter-company charges recorded once." },
  { title: "Numbers have to be built before a decision",
    find: ["Decision numbers come from a dashboard in seconds.",
           "Someone builds a spreadsheet over hours or days when you need numbers.",
           "Most decisions are made on gut feel."],
    cost: "Either a capable person spends days building reports instead of improving the business, or decisions skip the numbers altogether.",
    now: "Pick the three numbers you look at every week (for example cash, overdue receivables and gross margin) and have them prepared the same way, on the same day.",
    system: "Those numbers become reports on live data, so nobody rebuilds them by hand." },
  { title: "Data errors that cost money",
    find: ["Data errors rarely cost you money.",
           "Data errors cost you money about once a month.",
           "Data errors cost you money every week."],
    cost: "A wrong price, a duplicate entry or a missed order is a cost that never appears as its own line, so it is rarely counted.",
    now: "For two weeks, log every error that costs money: what it was, where it was typed and what it cost. The log usually points to one or two places where data is retyped.",
    system: "Prices, customer terms and product data are entered once and reused, which removes the places where the errors start." }
];

// Points for answer index i of question q
function hcPoints(q, i) { return QUESTIONS[q].scores ? QUESTIONS[q].scores[i] : i; }
function hcBand(score) { return BANDS.find(b => score >= b.min && score <= b.max); }
