/* ═══════════════════════════════════════════════════════════════════════════
   screening.js — begin-screening, review, review-safety, review-done

   begin-screening.html is a plain list of links; it needs nothing here beyond
   the shared animations, which script.js already runs.

   review.html is the one that does work. It is a single page serving all ten
   infusions: it reads ?drip=<slug>, paints itself for that infusion, and hands
   the slug to Form 1 as a prefill. Ten near-identical form pages would drift
   apart the first time a price moved — this one cannot.

   All ten infusions share ONE intake chain rather than ten near-identical
   forms, which would drift apart the first time a price or a question moved.
   The patient-facing chain is TWO steps, both online, both free:

     1. INTAKE  — name, email, phone, which infusion.   (review.html embeds it)
     2. SCREENING — the pre-infusion questions, built into review-safety/.
                  See THE SCREENING further down.

   There is no third step and no payment. The full medical history is a
   separate Jotform the practice fills out WITH the patient on an iPad in the
   office; it is never linked from this site and MEDICAL below is recorded
   only so the id is findable.

   Step 1 redirects to step 2, and step 2 redirects to review-done.html — the
   confirmation. Each redirect passes the patient's details in the query
   string, so nobody is asked their name twice; both receiving pages scrub
   that query string out of the address bar once they have read it.

   The two redirect URLs are set inside Jotform, not here:
     intake  →  …/htmls/review-safety.html?first={fullLegal:first}&last={fullLegal:last}
                &email={emailAddress}&phone={phoneNumber}&drip={whichIv}
     urgent  →  …/htmls/review-done.html?drip={whichIv}&first={fullLegal:first}
   ═══════════════════════════════════════════════════════════════════════════ */

/* ▸ THE ONLY BLOCK TO EDIT.
   Each page embeds one of these; the redirect between them is configured
   inside Jotform, not here. MEDICAL is the in-office iPad form — reference
   only, never embedded. Blank url shows the phone fallback, not a dead
   iframe. */
const FORMS = {
    intake:  'https://hipaa.jotform.com/262494642474061',
    urgent:  'https://hipaa.jotform.com/262484460970059',
    medical: 'https://hipaa.jotform.com/262387848695075',  // in-office only
};

/* Jotform's field name for the infusion dropdown on the intake form. The
   options there are the MENU names below, verbatim — if you rename an infusion,
   rename it in both places or the dropdown arrives blank. */
const INTAKE_DRIP_FIELD = 'dropdown3';


const MENU = {
    'glutathione':         { name: 'Glutathione IV Injection',  price: '$200', chair: '30 min', tone: '#7FA08C', img: 'glutathione' },
    'antioxidant':         { name: 'Antioxidant \u00d73 Reset', price: '$400', chair: '1 h 15', tone: '#4F7D5E', img: 'antioxidant' },
    'immun-o-boost':       { name: 'Immun-O-Boost IV Support',  price: '$550', chair: '2 h 30', tone: '#D9982A', img: 'immuneoboost' },
    'revive':              { name: 'Revive IV Support',         price: '$325', chair: '1 h 15', tone: '#35707F', img: 'revive' },
    'liquixo':             { name: 'LIQUIXO Muscle Recovery',   price: '$395', chair: '45 min', tone: '#B34E37', img: 'liquixo' },
    'stress-brain':        { name: 'Stress & Brain Wellness',   price: '$350', chair: '1 h 30', tone: '#7A5F98', img: 'brainwellness' },
    'customized':          { name: 'Customized IV Infusion',    price: 'By consultation', chair: 'Individual', tone: '#C1963F', img: 'customized' },
    'b12':                 { name: 'B12 Injection',             price: '$75',  chair: 'IM shot', tone: '#2F6FD6', img: 'injections/b12' },
    'vitamin-d3':          { name: 'Vitamin D3 Injection',      price: '$75',  chair: 'IM shot', tone: '#D9A21E', img: 'injections/vitamin-d3' },
};

/* ?drip= is a slug on step I (from the picker) and the infusion NAME on step
   II (relayed by Jotform from its dropdown). Resolve either. */
const findDrip = (raw) => {
    if (!raw) return null;
    if (MENU[raw]) return { slug: raw, ...MENU[raw] };
    const hit = Object.entries(MENU).find(([, d]) => d.name === raw);
    return hit ? { slug: hit[0], ...hit[1] } : null;
};

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const RM = matchMedia('(prefers-reduced-motion: reduce)');


/* ── PAINT ───────────────────────────────────────────────────────────────────
   Fill the green panel from the infusion: bottle, tone, name, chair, price.
   An unknown or absent infusion is not an error — the panel keeps its generic
   wording and the customised bottle, and the swap line explains. */
const paint = () => {
    const side = $('#bsSide');
    if (!side) return null;                       // not a review page

    const drip = findDrip(new URLSearchParams(location.search).get('drip'));
    const swap = $('#bsSwap');

    if (!drip) {
        /* Nothing chosen. On a step that still has a form there is something to
           offer — carry on, or go back and pick one. On the confirmation page
           there is nothing left to continue TO, so its own wording stands. */
        if (swap && !$('#bsDone')) {
            swap.hidden = false;
            swap.innerHTML = 'No infusion chosen yet. You can continue and let physician screening '
                + 'guide the next step, or <a href="../begin-screening/">choose one first</a>.';
        } else if (swap) {
            swap.hidden = false;
        }
        return null;
    }

    side.style.setProperty('--tone', drip.tone);
    const img = $('#bsBottleImg');
    if (img) { img.src = drip.img.includes('/') ? `../assets/${drip.img}.webp` : `../assets/drips/${drip.img}.webp`; img.alt = drip.name; }

    const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
    set('#bsName',  drip.name);
    set('#bsChair', drip.chair);
    set('#bsPrice', drip.price);
    if (swap) swap.hidden = false;

    /* Pre-select the same infusion in the step-one dropdown. Without this the
       panel said Glutathione while the form said "Not sure yet", and the
       contact record reached Dr. Aronov as "Not sure yet" unless the patient
       noticed and changed it. Matched loosely: "×3" vs "x3", "&" vs "and". */
    const pick = $('#sqDrip');
    if (pick) {
        const key = (t) => t.toLowerCase().replace(/\u00d7/g, 'x').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
        const opt = [...pick.options].find((o) => key(o.value) === key(drip.name) || key(o.text) === key(drip.name));
        if (opt) pick.value = opt.value;
    }

    document.title = `${drip.name} — ${document.title}`;
    return drip;
};


/* ── CARRYING THE PATIENT BETWEEN STEPS ──────────────────────────────────────
   Each step is its own page on this site, and each embeds one Jotform. When a
   form is submitted, Jotform redirects to the NEXT page here and puts the
   patient's details in the query string. That page reads them and passes them
   into its own iframe, so the patient is asked for their name exactly once.

       review.html          → intake form  → redirects to…
       review-safety.html   → urgent form  → redirects to…
       review-done.html     → no form. Confirms, and says the practice calls
                              within 24–48 hours.

   Two separate vocabularies meet here, so keep them straight:

     • The SITE's own short params, below. These travel page → page and are
       ours to name.
     • JOTFORM's field names, in FIELDS. Those are fixed by the form and are
       the unique names WITHOUT the qID prefix — {fullLegal:first}, never
       {q16_fullLegal:first}, which silently prefills nothing.

   The Jotform redirect URLs are configured inside Jotform, not here. They must
   emit the site params below — see README-intake-chain.md. */
const CARRY = ['first', 'last', 'email', 'phone', 'drip'];

/* Site param  →  Jotform field name on the urgent form. */
const FIELDS = {
    first: 'fullLegal[first]',
    last:  'fullLegal[last]',
    email: 'emailAddress',
    phone: 'phoneNumber',
    drip:  'whichIv',
};


/* ── SCRUB THE ADDRESS BAR ───────────────────────────────────────────────────
   Once the patient's details have been handed to the form — or, on the last
   page, once the panel has been painted — they have no further business
   sitting in the address bar.

   This is not cosmetic. Left there they persist in browser history and in the
   back/forward cache on whatever machine this is — a shared laptop, a family
   iPad, a phone someone hands to a friend — and they are readable over
   anyone's shoulder for as long as the page is open. replaceState rewrites the
   entry rather than adding one, so Back still goes where the patient expects.

   What this does NOT undo: the request that carried these params has already
   reached the host, so they may sit in access logs. That is inherent to
   Jotform redirecting by GET, and is a question for whoever holds the hosting
   BAA. */
const scrub = () => {
    if (!location.search) return;
    if (!window.history?.replaceState) return;
    history.replaceState(null, '', location.pathname + location.hash);
};


/* ── EMBED ───────────────────────────────────────────────────────────────────
   One embed for both pages. The iframe declares which form it wants with
   data-form="intake|urgent"; everything else follows from that.

   Arriving with no infusion is a valid path — the intake form asks anyway, and
   the physician may recommend a different one. So the frame loads regardless;
   only an unconfigured form leaves the phone fallback showing, which is why
   this can go live one step at a time. */
const embed = (drip) => {
    const slot  = $('#screeningForm');
    const soon  = $('#bsSoon');
    const frame = $('#ctScreenFrame');
    if (!slot || !frame) return;

    const which = frame.dataset.form || 'intake';
    const src = FORMS[which];
    if (!src) return;                   // not configured — keep the fallback

    const url = new URL(src);
    const here = new URLSearchParams(location.search);

    if (which === 'intake') {
        /* Step one. Nothing to carry in yet — the only thing we know is which
           infusion they clicked, and the dropdown value must match the option
           text on the Jotform exactly, so it comes from MENU not the slug. */
        if (drip) {
            url.searchParams.set(INTAKE_DRIP_FIELD, drip.name);
            /* Kept for the record so a submission traces back to the page it
               started on, even if they change the dropdown. */
            url.searchParams.set('interest', drip.slug);
        }
    } else {
        /* Step two. Relay whatever step one sent us.
           A missing value is not an error — the patient can still type it — so
           blanks are skipped rather than passed through as empty strings, which
           would overwrite a value Jotform had already remembered. */
        CARRY.forEach((key) => {
            const val = here.get(key);
            if (val) url.searchParams.set(FIELDS[key], val);
        });
    }

    frame.src = url.toString();

    if (which !== 'intake') scrub();

    slot.hidden = false;
    soon?.setAttribute('hidden', '');

    autosize(frame);
};


/* Jotform is taller than any height we could guess, and a fixed height gives
   the iframe its own scrollbar inside the page — two nested scroll areas,
   which is horrible on a trackpad and worse on a phone. Jotform posts its real
   height to the parent, so listen for that and let the frame grow. The CSS
   min-height covers us until it arrives. */
const autosize = (frame) => {
    window.addEventListener('message', (ev) => {
        let host;
        try { host = new URL(ev.origin).hostname; } catch { return; }
        if (!/(^|\.)jotform\.com$/.test(host)) return;

        const data = typeof ev.data === 'string' ? ev.data : '';
        const [action, height] = data.split(':');
        if (action === 'setHeight' && Number(height) > 0) {
            frame.style.height = `${Number(height)}px`;
        }
    });
};



/* ── THE TITLE SEQUENCE ──────────────────────────────────────────────────────
   Plays itself on begin-screening.html. No button to press — the skip is a
   courtesy, not the way through. Runs on every load of the page: the class is
   set in <head> before first paint so nothing flashes through underneath.

   If anything here throws, finish() still runs from the catch, so a broken
   animation can never leave a dark panel covering the page. */
const cine = () => {
    const box = $('#bsCine');
    if (!box) return;
    /* Already seen this visit (see the <head> script) — nothing to play. */
    if (!document.documentElement.classList.contains('has-cine')) { box.remove(); return; }

    /* The cue the picker waits on. Fired once, at the moment the curtain
       starts to lift rather than after it has gone, so the two shots overlap. */
    let fired = false;
    const cue = () => {
        if (fired) return;
        fired = true;
        document.dispatchEvent(new CustomEvent('ave:curtain'));
    };

    const done = () => {
        document.documentElement.classList.remove('has-cine');
        box.remove();
        cue();
    };

    /* No GSAP, or motion reduced — clear it and show the page. */
    if (typeof window.gsap === 'undefined' || RM.matches) { done(); return; }

    const skip = $('#bsSkip');
    const q = (sel) => box.querySelector(sel);

    const tl = gsap.timeline({ onComplete: done });

    tl.fromTo(q('.bs-cine__mark'), { opacity: 0, y: 14, scale: .94 },
              { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'expo.out' })
      .fromTo(q('.bs-cine__kicker'), { opacity: 0, y: 8 },
              { opacity: 1, y: 0, duration: .7, ease: 'power2.out' }, '-=.5')
      .fromTo(q('.bs-cine__line--1'), { opacity: 0, y: 22 },
              { opacity: 1, y: 0, duration: .75, ease: 'expo.out' }, '-=.25')
      .fromTo(q('.bs-cine__line--2'), { opacity: 0, y: 22 },
              { opacity: 1, y: 0, duration: .75, ease: 'expo.out' }, '-=.5')
      .fromTo(q('.bs-cine__line--3'), { opacity: 0, y: 22 },
              { opacity: 1, y: 0, duration: .8, ease: 'expo.out' }, '-=.5')
      .to(q('.bs-cine__rule'), { width: '11rem', duration: .8, ease: 'power3.inOut' }, '-=.35')
      .fromTo(q('.bs-cine__sub'), { opacity: 0 },
              { opacity: 1, duration: .7, ease: 'none' }, '-=.45')
      .fromTo(skip, { opacity: 0 }, { opacity: 1, duration: .5 }, '-=.6')
      /* hold, then clear — the cue goes out as the fade begins, not after it */
      .to(box, { opacity: 0, duration: .85, ease: 'power2.inOut', onStart: cue }, '+=1.1')
      .to(box, { duration: .01 });

    skip?.addEventListener('click', () => { tl.kill(); done(); });

    /* Escape gets you out too — a fixed dark overlay with no keyboard exit is
       a trap for anyone not using a mouse. */
    const esc = (ev) => {
        if (ev.key !== 'Escape') return;
        tl.kill(); done();
        window.removeEventListener('keydown', esc);
    };
    window.addEventListener('keydown', esc);
};


/* ── THE CHOICE ──────────────────────────────────────────────────────────────
   The picker's entrance, held paused until the title card starts to lift so
   the two overlap. The cards rise in reading order — left to right, row by
   row — which reads as an arrangement rather than a list loading. The bottle
   is not animated separately from its card any more: it arrives with it.

   Returns a play() function, or null if there is nothing to play. */
const choose = () => {
    const sec  = $('#choose');
    const grid = $('#bsBags');
    if (!sec || !grid) return null;

    const cells = [...grid.querySelectorAll('.bs-bag__cell')];
    const lines = [...sec.querySelectorAll('.bs-h1 .l > span')];
    const eye   = $('#bsEyebrow');
    const lede  = $('#bsLede');
    const count = $('#bsCount');
    const unsure = sec.querySelector('.bs-unsure');

    [eye, lede, count, unsure, ...lines].forEach((el) => { if (el) el.dataset.done = '1'; });

    /* Phones take the same path as reduced motion, as the review pages do in
       rise(): the headline and the cards are simply there, never restaged. */
    const PHONE = matchMedia('(max-width: 780px)').matches;

    if (!cells.length || typeof window.gsap === 'undefined' || RM.matches || PHONE) {
        [eye, lede, count, unsure].forEach((el) => { if (el) { el.style.opacity = 1; el.style.transform = 'none'; } });
        lines.forEach((el) => { el.style.transform = 'none'; });
        return null;
    }

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });

    if (eye) tl.fromTo(eye, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .6 });
    if (lines.length) tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: .1 }, '-=.35');
    if (count) tl.fromTo(count, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .7 }, '-=.8');
    if (lede)  tl.fromTo(lede,  { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .75 }, '-=.7');

    tl.fromTo(cells,
        { opacity: 0, y: 46, scale: .96 },
        { opacity: 1, y: 0, scale: 1, duration: 1.15, stagger: { each: .05, from: 'start' } }, '-=.5');

    if (unsure) tl.fromTo(unsure, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .7 }, '-=.8');

    return () => tl.play();
};


/* ── THE ROOM SETTLES ────────────────────────────────────────────────────────
   The review pages' entrance. Built paused and released by the curtain cue so
   it overlaps the title card fading, the same way the picker does on
   begin-screening — one continuous move, not "animation ends, page appears".

   Order is the order you would read the page in: the green panel slides in
   from the left and settles; the bottle lands on it; the progress line draws
   to your step; then the headline rides up line by line, the lede follows,
   and the form frame rises last with its gold rule drawing across the top.

   Everything here is claimed with data-done so contact.js's scroll reveal
   leaves it alone — the two fighting is how a masthead ends up blank. */
const rise = () => {
    const side  = $('#bsSide');
    const stage = $('#bsStage');
    if (!side || !stage) return null;

    const lines = [...stage.querySelectorAll('.bs-h1 .l > span')];
    const eye   = $('#bsEyebrow');
    const lede  = $('#bsLede');
    const frame = $('#screeningForm:not([hidden]), #bsSoon:not([hidden]), #bsDone:not([hidden])');
    const note  = $('#bs911');
    const path  = $('#bsPath');
    const bottle = $('#bsBottleImg');
    const sideBits = [...side.querySelectorAll('.bs-side__back, .bs-side__id, .bs-side__dr')];

    [eye, lede, ...lines, frame, note, side, stage].forEach((el) => { if (el) el.dataset.done = '1'; });

    const fill = () => { if (path) path.style.setProperty('--fill', side.dataset.fill || '0'); };
    const drawFrame = () => { if (frame) frame.style.setProperty('--draw', '1'); };

    /* Phones take the same path as reduced motion: the form is simply there.
       The staged entrance put the frame last, about two seconds in, and on a
       phone the frame is the whole point of the page. */
    const PHONE = matchMedia('(max-width: 780px)').matches;

    if (typeof window.gsap === 'undefined' || RM.matches || PHONE) {
        [eye, lede, frame, note, side].forEach((el) => { if (el) { el.style.opacity = 1; el.style.transform = 'none'; } });
        lines.forEach((el) => { el.style.transform = 'none'; });
        fill(); drawFrame();
        return null;
    }

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });

    tl.fromTo(side, { opacity: 0, x: -34, rotateY: 6, transformOrigin: 'left center' },
                    { opacity: 1, x: 0,  rotateY: 0, duration: 1.15 })
      .fromTo(sideBits, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .7, stagger: .08 }, '-=.75');

    if (bottle) {
        tl.fromTo(bottle, { opacity: 0, y: 26, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: 1.1 }, '-=.9');
    }
    tl.add(fill, '-=.6');

    if (eye) tl.fromTo(eye, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .6 }, '-=.9');
    if (lines.length) tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.05, stagger: .1 }, '-=.45');
    if (lede) tl.fromTo(lede, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .75 }, '-=.7');
    if (frame) {
        tl.fromTo(frame, { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 1.15 }, '-=.55')
          .add(drawFrame, '-=.9');
    }
    if (note) tl.fromTo(note, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .6 }, '-=.7');

    return () => tl.play();
};


/* ── GREET BY NAME ───────────────────────────────────────────────────────────
   review-done.html reads ?first= so the headline can say "Thank you, Jane."
   Optional in both directions: no name and it just says "Thank you." The value
   is written with textContent, never innerHTML — it arrives from a query string
   and is treated as text, not markup. Trimmed to a sane length so a pasted
   paragraph cannot blow the headline apart. */
const greet = () => {
    const here = new URLSearchParams(location.search);

    const slot = $('#bsWho');
    if (slot) {
        const first = (here.get('first') || '').trim();
        if (first) slot.textContent = `, ${first.slice(0, 24)}`;
    }

    /* The reference is what the patient quotes on the phone, so it has to be
       visible somewhere they can screenshot. textContent, never innerHTML — it
       arrives from a query string and is treated as text, not markup. */
    const ref = $('#bsRef');
    if (ref) {
        const code = (here.get('ref') || '').trim();
        if (code) {
            ref.textContent = `Reference ${code.slice(0, 20)}`;
            ref.hidden = false;
        }
    }

    /* #r1: an answer needs physician review. #r2: the same, and one of them was
       about a current infection. Read once, then dropped from the address bar. */
    const review = $('#bsReview');
    if (review && /^#r[12]$/.test(location.hash)) {
        review.hidden = false;
        $('#bsReviewInf').hidden = location.hash !== '#r2';
        history.replaceState?.(null, '', location.pathname + location.search);
    }
};


/* ── HOW IT WORKS DRAWS ITSELF ───────────────────────────────────────────────
   The gold line across the four steps, and the line under the picker headline,
   draw when they scroll into view. CSS does the drawing; this just says when. */
const draw = () => {
    const line = $('#bsLine');
    if (!line || !('IntersectionObserver' in window)) { line?.style.setProperty('--draw', '1'); line?.classList.add('is-drawn'); return; }
    const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            line.style.setProperty('--draw', '1');
            line.classList.add('is-drawn');
            io.disconnect();
        });
    }, { threshold: .35 });
    io.observe(line);
};


/* ── NAME THE TITLE SEQUENCE ─────────────────────────────────────────────────
   review.html opens on the same title card as begin-screening, but it can say
   what the patient actually came for. Runs before cine() so the name is in
   place for the first frame — a card that says "IV support." and then swaps to
   the infusion mid-animation reads as a bug. Falls back to the generic wording
   already in the markup when no infusion was chosen. */
const nameCine = () => {
    const slot = $('#bsCineDrip');
    if (!slot) return;
    const drip = findDrip(new URLSearchParams(location.search).get('drip'));
    if (!drip) return;
    slot.innerHTML = `<em>${drip.name}</em>`;
};


/* ═══════════════════════════════════════════════════════════════════════════
   THE SCREENING — review-safety.html
   ───────────────────────────────────────────────────────────────────────────
   Dr. Aronov's Pre-Infusion Medical Safety Screening Questionnaire (Dec 2026):
   fourteen questions in five sections, 5 split into 5A and 5B, one per screen,
   yes or no. It replaced the earlier twenty-four.

   What a YES does is set per question by `yes`:
     'emergency'  the red screen with the 911 dialler. Nothing is submitted.
     'urgent'     the same red screen; the practice is told, so nobody books it.
     'decline'    the calm stop inside the card; the practice is told.
     'review'     not a stop. The patient sees a short note and carries on, and
                  the record says a physician must look before anything is booked.
   Passing is not approval, and this must never say that it is.

   WHERE THE ANSWERS LIVE: in ANSWERS below, in memory, and nowhere else.
   Nothing reaches localStorage, sessionStorage, a cookie or the query string.
   ═══════════════════════════════════════════════════════════════════════════ */

/* ▸ CLINICAL COPY — Dr. Aronov's wording for every title, question, list and
   hint. Do not reword, reorder or renumber. */
const SECTIONS = {
    1: 'Emergency Symptoms & Allergies',
    2: 'Acute Illness, Infection & Dehydration',
    3: 'Kidney, Heart & Liver Health',
    4: 'Recent Medical Events & Upcoming Procedures',
    5: 'Pregnancy & Breastfeeding',
};

const NOW_ANY = 'Are you currently experiencing any of the following?';
const REVIEW  = 'Our physician will review this answer before your IV infusion can be scheduled. Please continue with the remaining questions.';
const CLEAR   = 'Our physician needs to review this answer and give medical clearance before an IV infusion can be scheduled. Please continue with the remaining questions.';
const URGENT_LINE = 'If you are currently experiencing any emergency symptoms, contact emergency services or go to the nearest emergency room immediately. Do not wait to complete this form.';
const ADJUNCT_LINE = 'Immune-supportive IV infusions are wellness adjuncts and do not replace prescribed medical treatments for active infections.';

const QUESTIONS = [
  { n: '1', sec: 1, t: 'Cardiac & Respiratory Symptoms', yes: 'emergency',
    q: NOW_ANY,
    list: [
      'Chest pain, pressure, squeezing, or tightness (with or without pain spreading to your arm, shoulder, back, neck, or jaw)',
      'New or severe shortness of breath, or difficulty breathing',
      'Blue or gray tint to your lips or fingernails',
    ],
    r: 'These symptoms may indicate a serious heart or breathing problem. Stop and call 911 now.' },
  { n: '2', sec: 1, t: 'Blood Pressure & Heart Rhythm', yes: 'emergency',
    q: NOW_ANY,
    list: [
      'Fainting or feeling like you are about to faint',
      'A rapid or irregular heartbeat paired with chest pain, severe weakness, or dizziness',
      'Unusually high blood pressure paired with chest pain, shortness of breath, severe headache, weakness/numbness, blurred vision, confusion, or trouble speaking',
    ],
    hint: 'High blood pressure without these symptoms does not automatically disqualify you. Our physician will check and evaluate your blood pressure before treatment.',
    r: 'These symptoms may indicate a serious heart or circulation problem. Stop and call 911 now.' },
  { n: '3', sec: 1, t: 'Neurological Symptoms', yes: 'emergency',
    q: NOW_ANY,
    list: [
      'Sudden weakness or numbness (especially on one side of the body) or facial drooping',
      'Sudden confusion, trouble speaking, or difficulty understanding speech',
      'Sudden vision changes or loss of balance',
      'A new seizure, loss of consciousness, or a sudden, severe headache',
    ],
    r: 'These may be symptoms of a stroke or another neurologic emergency. Stop and call 911 now.' },
  { n: '4', sec: 1, t: 'Abdominal & Gastrointestinal Emergencies', yes: 'emergency',
    q: NOW_ANY,
    list: [
      'Severe or worsening abdominal pain, or a hard, swollen abdomen',
      'Vomiting paired with an inability to pass stool or gas',
      'Vomiting blood or material that looks like coffee grounds',
      'Bloody stools or black, tarry stools',
    ],
    r: 'These symptoms may require emergency treatment. Seek emergency care now.' },
  { n: '5A', sec: 1, t: 'Active Allergic Reaction', yes: 'emergency',
    q: 'Are you currently experiencing swelling of your lips, tongue, or throat, or difficulty breathing due to a possible allergic reaction?',
    hint: 'If Yes, stop immediately and contact emergency services.',
    r: 'This may be anaphylaxis, a life-threatening emergency. Follow your emergency allergy plan and call 911 now.' },
  { n: '5B', sec: 1, t: 'History of Severe Allergies', yes: 'review',
    q: 'Have you ever experienced any of the following?',
    list: [
      'A severe allergic reaction (anaphylaxis) or a reaction requiring emergency epinephrine (EpiPen)',
      'A severe reaction to a previous IV infusion, injection, medication, contrast dye, or insect sting',
      'A diagnosis of sulfite sensitivity or sulfite-triggered asthma',
    ],
    hint: 'A history of severe allergies does not automatically disqualify you, but it requires physician review before scheduling.',
    note: [REVIEW],
    flag: 'Physician review and ingredient check before booking.' },

  { n: '6', sec: 2, t: 'Severe Infection', yes: 'urgent',
    q: 'Are you currently experiencing severe or rapidly worsening infection symptoms, persistent uncontrollable shaking chills, confusion, or extreme weakness?',
    r: 'These may be symptoms of a severe infection. Get urgent or emergency medical evaluation now.' },
  { n: '7', sec: 2, t: 'Viral Illness & Current Medications', yes: 'review',
    q: 'Are you currently experiencing cold or flu-like symptoms, a fever, RSV, or another acute infection\u2014or are you currently taking antibiotics or antiviral medications?',
    hint: 'Answering Yes does not automatically disqualify you from receiving an immune-supportive IV infusion. Please finish the form so our physician can review your medications, assess your symptoms, and arrange any necessary infection-control precautions.',
    note: [REVIEW, ADJUNCT_LINE],
    infection: true,
    flag: 'Physician review before booking: medication compatibility and infection-control precautions.' },
  { n: '8', sec: 2, t: 'Stomach Virus, Food Poisoning & Dehydration', yes: 'review', hold: true,
    q: 'If you currently have vomiting, diarrhea, a stomach virus, or suspected food poisoning, do you also have any of the following? (If you have no stomach symptoms, select No.)',
    list: [
      'Persistent vomiting that prevents you from keeping fluids down',
      'Significantly decreased or absent urination',
      'Severe dizziness when standing or trouble walking safely',
      'Bloody diarrhea or diarrhea lasting more than 48 hours',
      'A persistent high fever or rapidly worsening symptoms',
    ],
    hint: 'Mild stomach viruses, uncomplicated food poisoning, and mild dehydration do not automatically disqualify you from IV hydration. Our physician will determine your eligibility.',
    note: [REVIEW, URGENT_LINE],
    flag: 'Physician triage before booking: severity and whether an outpatient visit is suitable.' },

  { n: '9', sec: 3, t: 'Kidney Function & Fluid Restrictions', yes: 'review', hold: true,
    q: 'Do any of the following apply to you?',
    list: [
      'You receive dialysis, have Stage 4 or 5 kidney disease, or have been told your kidneys have severely reduced filtering function',
      'A doctor has instructed you to restrict your fluid intake due to heart or kidney disease',
      'You are experiencing significantly decreased urine output, worsening swelling, rapid unexplained weight gain, or shortness of breath from fluid buildup',
    ],
    note: [CLEAR, URGENT_LINE],
    flag: 'Physician medical clearance before booking.' },
  { n: '10', sec: 3, t: 'Liver Disease', yes: 'review', hold: true,
    q: 'Have you ever been diagnosed with cirrhosis, liver failure, portal hypertension, fluid buildup in the abdomen (ascites), confusion caused by liver disease (hepatic encephalopathy), or liver-related jaundice?',
    note: [CLEAR],
    flag: 'Physician medical clearance before booking.' },

  { n: '11', sec: 4, t: 'Recent or Upcoming Procedures', yes: 'review', hold: true,
    q: 'Do either of the following apply to you?',
    list: [
      'Past 30 days: You had an emergency room visit, hospitalization, surgery, anesthesia, or serious injury and are still recovering, having symptoms, under medical restrictions, or waiting for medical clearance',
      'Next 14 days: You are scheduled for surgery, hospitalization, or an invasive medical procedure',
    ],
    note: [CLEAR],
    flag: 'Physician medical clearance before booking.' },
  { n: '12', sec: 4, t: 'Unresolved Medical Symptoms', yes: 'review', hold: true,
    q: 'Are you currently experiencing any new, unexplained, or worsening symptoms for which medical evaluation, testing, or follow-up has not yet been completed?',
    note: [CLEAR, URGENT_LINE],
    flag: 'Physician medical clearance before booking.' },
  { n: '13', sec: 4, t: 'Recent Heart or Brain Events', yes: 'review', hold: true,
    q: 'Do any of the following apply to you?',
    list: [
      'Past 3 months: Heart attack, acute coronary syndrome, unstable angina, coronary stent placement, heart or major vascular surgery, or hospitalization for heart failure or a serious irregular heartbeat',
      'Past 30 days: Stroke or mini-stroke (TIA)',
      'Current: An untreated, recently repaired, or actively monitored brain aneurysm',
    ],
    note: [CLEAR],
    flag: 'Physician medical clearance before booking.' },

  { n: '14', sec: 5, t: 'Pregnancy & Breastfeeding', yes: 'decline',
    q: 'Are you currently pregnant, possibly pregnant, or breastfeeding?',
    r: 'Elective IV ingredients may not be safe or appropriately dosed during pregnancy or breastfeeding. Alpha Vital Elite does not offer infusions during this time.' },
];
const TOTAL = 14;                       /* 5A and 5B are both question 5 */

/* Every "review" question answered yes, in order. */
const flags = () => QUESTIONS.filter((item, i) => item.yes === 'review' && ANSWERS[i] === 'yes');


/* ▸ JOTFORM — two forms, both on the practice's HIPAA account.
   ──────────────────────────────────────────────────────────────────────────
   Field names and endpoints were read off the live forms' own HTML, not
   guessed. If a field is ever added, moved or renamed inside Jotform these
   names change — re-read them from the form source rather than editing by eye.
   A wrong name does not throw; it posts a blank, which is worse.

   The patient never sees either form. They fill in our fields, in our page,
   and we post on their behalf into a hidden iframe. */
const JOTFORM = {

    /* Step 1 — sent the moment they finish their details, before question one.
       Name is one Full Name field here, not two text boxes, so first and last
       post as [first] and [last] sublabels of the same question. */
    contact: {
        action: 'https://hipaa-submit.jotform.com/submit/262506232577054',
        formID: '262506232577054',
        fields: {
            first: 'q2_q2_fullname0[first]',
            last:  'q2_q2_fullname0[last]',
            email: 'q3_q3_email1',
            phone: 'q4_q4_phone2[full]',
            drip:  'q5_q5_dropdown3',
            ref:   'q6_q6_textbox4',
        },
    },

    /* Step 2 — sent when the screening is finished, or when an 'urgent' or
       'decline' answer ends it, so the practice knows not to book. An
       'emergency' answer sends nothing. */
    answers: {
        action: 'https://hipaa-submit.jotform.com/submit/262505471570051',
        formID: '262505471570051',
        fields: {
            ref:       'q2_q2_textbox0',
            name:      'q3_q3_textbox1',
            email:     'q4_q4_email2',
            phone:     'q5_q5_textbox3',
            drip:      'q6_q6_textbox4',
            outcome:   'q7_q7_textbox5',
            stoppedAt: 'q8_q8_textbox6',
            reason:    'q9_q9_textarea7',
            emergency: 'q10_q10_textbox8',
            log:       'q11_q11_textarea9',
        },
    },
};

const PHONE = '+13477148660';


/* $ and RM are already defined at the top of this file. */
let step = 0;                  /* index of the question on screen */
const ANSWERS = [];            /* 'yes' | 'no', index-aligned */
const PATIENT = {};            /* filled by step one, read by step two */

/* Ties the two submissions together in Dr. Aronov's inbox. Deliberately not a
   name or an email — those change and repeat; this does not. */
const REF = 'AVE-' + Date.now().toString(36).toUpperCase().slice(-5)
          + Math.random().toString(36).toUpperCase().slice(2, 5);


/* ── POSTING ─────────────────────────────────────────────────────────────────
   A real form POST into a hidden iframe, not fetch(). Jotform's submit endpoint
   sends no CORS headers, so fetch is blocked outright; a form POST is not.
   Neither can read the response back, which is why the setup notes insist on a
   live test — Jotform's own notification email is the only real receipt.

   Fire-and-forget on purpose. Nothing waits on this, so a slow or failed post
   can never delay a 911 screen appearing. */
const post = (cfg, values) => {
    if (!cfg.action) { console.error('[screening] no action configured', cfg); return null; }

    const sink = document.createElement('iframe');
    sink.style.display = 'none';
    sink.name = 'sq-' + Math.random().toString(36).slice(2, 9);
    document.body.appendChild(sink);

    const f = document.createElement('form');
    f.method = 'POST';
    f.target = sink.name;
    f.action = cfg.action;
    f.style.display = 'none';

    Object.entries(values).forEach(([key, val]) => {
        const name = cfg.fields[key];
        if (!name) return;
        const el = document.createElement('input');
        el.type = 'hidden'; el.name = name; el.value = val == null ? '' : String(val);
        f.appendChild(el);
    });

    const id = document.createElement('input');
    id.type = 'hidden'; id.name = 'formID'; id.value = cfg.formID;
    f.appendChild(id);

    /* Jotform's spam check. Its own form script sets simple_spc to
       "<formID>-<formID>" on load; a POST without it is treated as a bot and
       silently dropped — which is why submissions were never arriving. The
       other three mirror what a real Jotform submit sends (website is the
       honeypot and must stay empty). */
    [
        ['simple_spc', cfg.formID + '-' + cfg.formID],
        ['submitSource', 'form'],
        ['jsExecutionTracker', 'build-date-' + Date.now()],
        ['website', ''],
    ].forEach(([name, value]) => {
        const el = document.createElement('input');
        el.type = 'hidden'; el.name = name; el.value = value;
        f.appendChild(el);
    });

    document.body.appendChild(f);
    try {
        f.submit();
        console.info('[screening] posted to', cfg.formID, Object.keys(values).join(', '));
    } catch (err) {
        console.error('[screening] POST FAILED', cfg.formID, err);
        return null;
    }
    return sink;
};

/* Every question and its answer, as Dr. Aronov would read it down the page.
   Unanswered questions are marked rather than omitted, so a stop at question 6
   does not look like a form that lost half its fields. */
const answerLog = () => QUESTIONS.map((item, n) => {
    const a = ANSWERS[n];
    return item.n + '. ' + item.t + '\n   ' + item.q
         + (item.list ? '\n   - ' + item.list.join('\n   - ') : '')
         + '\n   ANSWER: ' + (a ? a.toUpperCase() : 'not reached')
         + (item.flag && a === 'yes' ? '  \u2192 ' + item.flag.toUpperCase() : '');
}).join('\n\n');


/* ── THE RAIL ────────────────────────────────────────────────────────────────
   One tick per question, built once at boot. A percentage bar
   would say "partway through"; this says how many questions there are and
   exactly which one you are on, which is what somebody actually wants to know
   at question seven. */
const buildRail = (rail) => {
    if (!rail) return [];
    const frag = document.createDocumentFragment();
    QUESTIONS.forEach(() => {
        const t = document.createElement('span');
        t.className = 'sq__t';
        frag.appendChild(t);
    });
    rail.appendChild(frag);
    return [...rail.children];
};


/* Warm the handoff. review-done.html shares this stylesheet and script, so by
   the time it is asked for the only new bytes are its own markup. Called once,
   four questions out. */
let warmed = false;
const warm = () => {
    if (warmed) return;
    warmed = true;
    const l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = '../review-done/';
    document.head.appendChild(l);
};


/* ── THE SCREENER ────────────────────────────────────────────────────────── */
const screener = () => {
    const card = $('#screeningForm');
    if (!card) return;                              /* not this page */

    const side  = $('#bsSide');
    const ticks = buildRail($('#sqRail'));
    const head  = $('#sqHead');
    const now   = $('#sqNow');
    const qText = $('#sqQ');
    const back  = $('#sqBack');
    const halt  = $('#sqHalt');
    const theme = $('#themeColor');

    const pane = (id) => {
        ['sqIntro', 'sqQuestion', 'sqStop', 'sqPass'].forEach((p) => {
            $('#' + p).classList.toggle('is-on', p === id);
        });
    };

    /* The green panel has to keep up. This was the bug: the pane changed, the
       step indicator beside it did not, so the patient was on step two being
       told they were on step one. */
    const setStep = (n) => {
        try {
            const one = n === 1;
            $('#bsPath1')?.classList.toggle('is-now', one);
            $('#bsPath1')?.classList.toggle('is-done', !one);
            $('#bsPath2')?.classList.toggle('is-now', !one);
            const num  = $('#sqBarNum');  if (num)  num.textContent  = one ? 'I' : 'II';
            const lab  = $('#sqBarStep'); if (lab)  lab.textContent  = one ? 'Your information' : 'Safety screening';
            const eye  = $('#bsEyebrow'); if (eye)  eye.textContent  = one ? 'Step one of two' : 'Step two of two';
            if (!one) {
                const [h1a, h1b] = document.querySelectorAll('#bsTitle .l > span');
                if (h1a && h1b) { h1a.textContent = 'Safety'; h1b.innerHTML = '<em>screening.</em>'; }
                const lede = $('#bsLede');
                if (lede) lede.textContent = 'Please answer Yes or No to each question below. Certain responses require '
                    + 'a quick review by our physician before your IV infusion can be scheduled.';
            }
            if (side) {
                side.dataset.numeral = one ? 'I' : 'II';
                side.dataset.fill = one ? '0' : '1';
                $('#bsPath')?.style.setProperty('--fill', one ? '0' : '1');
            }
        } catch (err) {
            /* A wrong step label is cosmetic. Questions not appearing is not —
               never let this throw into the caller. */
            console.error('[screening] setStep', err);
        }
    };

    /* ── question ─────────────────────────────────────────────────────────── */
    const ask = () => {
        ticks.forEach((t, n) => {
            t.classList.toggle('is-done', n < step);
            t.classList.toggle('is-now', n === step);
        });
        const item = QUESTIONS[step];
        now.textContent = item.n;
        $('#sqSec').textContent = 'Section ' + item.sec + ' \u00B7 ' + SECTIONS[item.sec];
        $('#sqTopic').textContent = item.t;
        qText.textContent = item.q;

        /* Most questions carry a list, some a note on how to answer. The time
           window that opens an item ("Past 30 days:") is set in bold. */
        const list = $('#sqList'), hint = $('#sqHint');
        list.replaceChildren(...(item.list || []).map((t) => {
            const li = document.createElement('li');
            const win = /^(Past|Next|Current)[^:]*:/.exec(t);
            if (win) {
                const b = document.createElement('b'); b.textContent = win[0];
                li.append(b, t.slice(win[0].length));
            } else li.textContent = t;
            return li;
        }));
        list.hidden = !item.list;
        hint.textContent = item.hint || '';
        hint.hidden = !item.hint;
        $('#sqNote').hidden = true;
        $('#sqAns').hidden = false;
        $('#sqBackText').textContent = 'Previous question';

        back.hidden = step === 0;
        head.hidden = false;
        pane('sqQuestion');
        qText.focus({ preventScroll: true });        /* hear the question first */

        /* The lists make some questions taller than a phone. If the last answer
           was tapped with the top of the card scrolled away, bring it back. */
        const bar = $('#head')?.getBoundingClientRect().bottom || 0;
        if (head.getBoundingClientRect().top < Math.max(bar, 0)) {
            head.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' });
        }

        /* Retrigger the keyframe. The reflow read is the documented way to
           restart a CSS animation and is cheaper than building a tween. */
        qText.classList.remove('is-new');
        void qText.offsetWidth;
        qText.classList.add('is-new');

        /* The thank-you page is fetched while they are still answering, so the
           handoff on the last question is instant rather than a cold load. */
        if (step === QUESTIONS.length - 4) warm();
    };

    /* ── record ───────────────────────────────────────────────────────────── */
    const record = (outcome, n) => {
        const item = n == null ? null : QUESTIONS[n];
        const up = flags();
        const nums = up.map((f) => 'Q' + f.n).join(', ');
        return post(JOTFORM.answers, {
            ref:       REF,
            name:      PATIENT.first + ' ' + PATIENT.last,
            email:     PATIENT.email,
            phone:     PATIENT.phone,
            drip:      PATIENT.drip,
            outcome:   item ? outcome
                     : up.some((f) => f.hold) ? 'DO NOT BOOK YET \u2014 PHYSICIAN CLEARANCE REQUIRED (' + nums + ')'
                     : up.length ? 'PHYSICIAN REVIEW REQUIRED BEFORE BOOKING (' + nums + ')'
                     : outcome,
            stoppedAt: item ? 'Question ' + item.n + ' of ' + TOTAL : 'None',
            reason:    item ? item.r
                     : up.length ? up.map((f) => 'Answered Yes to Q' + f.n + ' (' + f.t + '). ' + f.flag).join('\n')
                     : 'Answered No to all questions.',
            emergency: item && item.yes === 'urgent' ? 'YES \u2014 911 instruction shown' : 'No',
            log:       answerLog(),
        });
    };

    /* ── stop ─────────────────────────────────────────────────────────────────
       Two treatments, decided by the question. 'emergency' and 'urgent' take
       over the viewport; 'decline' stays in the card, in the house palette,
       because it is not an alarm.

       Where there is a record it is posted first and does not block — a slow
       network must never hold up a 911 screen. */
    const stop = (n) => {
        const item = QUESTIONS[n];
        const sent = item.yes !== 'emergency';
        const ref = 'Question ' + item.n + ' of ' + TOTAL + ' \u00B7 Screening ended \u00B7 Ref ' + REF;
        if (sent) record('STOPPED', n);

        if (item.yes === 'decline') {
            head.hidden = true;
            $('#sqStopReason').textContent = item.r;
            $('#sqStopRef').textContent = ref;
            pane('sqStop');
            $('#sqStopReason').focus({ preventScroll: true });
            card.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' });
            return;
        }

        $('#sqHaltReason').textContent = item.r;
        $('#sqHaltBody').innerHTML = 'Call 911 or go to the nearest emergency room. Do not wait for a call back, '
            + 'and do not drive yourself. <b>Alpha Vital Elite is not an emergency or urgent-care facility.</b> '
            + (sent ? 'No appointment has been scheduled.' : 'Your answers have not been submitted, and no appointment has been scheduled.');
        $('#sqHaltRef').textContent = ref;
        $('#sqHaltCall').hidden = false;

        if (theme) theme.content = '#6E120C';
        document.documentElement.style.overflow = 'hidden';
        $('#main')?.setAttribute('aria-hidden', 'true');
        $('#head')?.setAttribute('aria-hidden', 'true');
        halt.hidden = false;
        $('#sqCall').focus({ preventScroll: true });
    };

    /* A mis-tap on a long form is far likelier than a fabricated symptom,
       so the way back exists. The correction is posted as its own record rather
       than replacing the first — an audit trail that can only be added to. */
    const unstop = () => {
        halt.hidden = true;
        if (theme) theme.content = '#F6F1E7';
        document.documentElement.style.overflow = '';
        $('#main')?.removeAttribute('aria-hidden');
        $('#head')?.removeAttribute('aria-hidden');
        ANSWERS.length = step;
        ask();
    };

    /* ── pass ─────────────────────────────────────────────────────────────────
       The card confirms, then hands off to review-done.html — the thank-you
       page, with the seal, what-happens-next and the practice's number. A card
       inside a form is the wrong shape for "we are finished and we will call
       you"; a page they can screenshot is the right one.

       The redirect WAITS for the answers POST to land. Navigating away from an
       in-flight form submission cancels it, and a screening that silently fails
       to reach Dr. Aronov while telling the patient it arrived is the worst bug
       this thing could have. The iframe's load event fires when Jotform
       responds; the timer is the backstop for a network that never answers, and
       we go anyway rather than trapping somebody on a spinner. */
    const pass = () => {
        const sink = record('PASSED', null);
        const up = flags();
        head.hidden = true;
        if (up.length) {
            $('#sqPassTitle').innerHTML = 'Your answers need <em>physician review.</em>';
            $('#sqPassSub').textContent = 'Our physician will review your answers before an IV infusion can be scheduled.'
                + (up.some((f) => f.infection) ? ' ' + ADJUNCT_LINE : '');
        }
        $('#sqPassRef').textContent = 'Screening complete \u00B7 Ref ' + REF;
        pane('sqPass');
        card.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' });

        const q = new URLSearchParams({
            first: PATIENT.first || '',
            drip:  PATIENT.drip  || '',
            ref:   REF,
        });
        /* The thank-you page words itself differently after a flagged answer. That
           travels in the #fragment, which browsers never send to a server, and
           the page removes it once read. */
        const mark = !up.length ? '' : up.some((f) => f.infection) ? '#r2' : '#r1';
        const go = () => location.assign('../review-done/?' + q.toString() + mark);

        let gone = false;
        const once = () => { if (!gone) { gone = true; go(); } };
        /* Go as soon as the POST is acknowledged. The 150ms is the seal being
           seen, not a technical wait. The backstop covers a network that never
           answers — 1.6s, because past that the pause reads as a broken page
           rather than as work being done. */
        sink?.addEventListener('load', () => setTimeout(once, 150), { once: true });
        setTimeout(once, 1600);
    };

    /* ── step one: their details ──────────────────────────────────────────── */
    let contactCounted = false;
    $('#sqBegin').addEventListener('click', () => {
        const err = $('#sqErr');
        const val = (id) => ($(id).value || '').trim();

        if (!val('#sqFirst') || !val('#sqLast') || !val('#sqEmail') || !val('#sqPhone')) {
            err.textContent = 'Add your name, email and phone so the practice can reach you.';
            err.hidden = false; return;
        }
        if (!$('#sqEmail').checkValidity()) {
            err.textContent = 'That email address does not look right.';
            err.hidden = false; return;
        }
        err.hidden = true;

        PATIENT.first = val('#sqFirst');
        PATIENT.last  = val('#sqLast');
        PATIENT.email = val('#sqEmail');
        PATIENT.phone = val('#sqPhone');
        PATIENT.drip  = $('#sqDrip').value || 'Not sure yet';

        post(JOTFORM.contact, { ref: REF, ...PATIENT });

        /* Google Ads "Screening started (contact info)": counted only here, once the
           details are valid and sent - opening the page is not a lead. Event name and
           label only; no personal data goes to Google. */
        if (!contactCounted && typeof window.gtag === 'function') {
            contactCounted = true;
            try { window.gtag('event', 'conversion', { send_to: 'AW-18485585918/0Fa5CJ-HraUdEP7Pzu5E' }); } catch (e) {}
        }

        setStep(2);
        step = 0; ANSWERS.length = 0;
        ask();

        /* Phones: step one is taller than a question, so bring the top of the
           card back into view. Without this the first Yes / No can sit off
           screen in browsers that do not anchor the scroll position.
           Presentation only; nothing about the questions changes. */
        if (matchMedia('(max-width: 780px)').matches) {
            try { $('#bsStage')?.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' }); } catch (e) {}
        }
    });

    const next = () => {
        if (step === QUESTIONS.length - 1) { pass(); return; }
        step += 1;
        ask();
    };

    card.querySelectorAll('.sq__b').forEach((btn) => {
        btn.addEventListener('click', () => {
            const item = QUESTIONS[step];
            const answer = btn.dataset.answer;
            ANSWERS[step] = answer;
            if (answer === 'yes' && item.yes !== 'review') { stop(step); return; }
            /* Not a stop. Say what happens with this answer, then carry on. */
            if (answer === 'yes') {
                $('#sqNoteText').replaceChildren(...item.note.map((t) => {
                    const p = document.createElement('p'); p.textContent = t; return p;
                }));
                $('#sqAns').hidden = true;
                $('#sqNote').hidden = false;
                $('#sqBackText').textContent = 'Change this answer';
                back.hidden = false;
                $('#sqNoteGo').focus({ preventScroll: true });
                $('#sqNote').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'nearest' });
                return;
            }
            next();
        });
    });

    $('#sqNoteGo').addEventListener('click', next);

    back.addEventListener('click', () => {
        if (!$('#sqNote').hidden) { ANSWERS.length = step; ask(); return; }   /* same question again */
        if (step === 0) return;
        step -= 1;
        ANSWERS.length = step;
        ask();
    });

    $('#sqHaltBack').addEventListener('click', unstop);
    $('#sqStopBack').addEventListener('click', () => { pane('sqQuestion'); unstop(); });

    setStep(1);
};


/* ── BOOT ───────────────────────────────────────────────────────────────── */
const boot = () => {
    /* Read this before cine() runs — it clears the class on its way out. */
    const curtain = document.documentElement.classList.contains('has-cine');

    nameCine();

    /* Paint and embed FIRST. rise() animates whichever of the form frame or
       the phone fallback is visible, and it is embed() that decides which —
       stage after it and the real frame just pops in un-animated. */
    const drip = paint();
    greet();
    embed(drip);

    /* A page with no form has nothing to hand the params to, so the moment the
       panel and the headline have read them they come straight back out of the
       address bar. embed() does this itself on the pages that have a form. */
    if (!$('#ctScreenFrame')) scrub();

    /* Stage before anything paints, then let the title card decide when to
       release. choose() is begin-screening's grid, rise() is the review pages'
       room — a page has one or the other, never both. */
    const play = choose() || rise();

    cine();

    if (play) {
        if (curtain) document.addEventListener('ave:curtain', play, { once: true });
        else play();
    }

    draw();
    screener();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
    boot();
}

/* release the animation start-states if something upstream failed */
if (RM.matches) document.documentElement.classList.remove('ct-on');

export { boot, choose, FORMS, MENU, QUESTIONS, JOTFORM };
