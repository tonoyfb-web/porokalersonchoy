// Builds the public page from content.json. All text is escaped before it is shown.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const imagePath = (value, fallback) => /^uploads\/[a-f0-9]{24}\.(jpg|png|webp|gif)$/.test(value || '') ? value : fallback;
const tel = phone => {
    const t = String(phone).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9+]/g, '');
    return t.startsWith('01') ? '+88' + t : t;
};
const rich = v => esc(v).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

function page(c) {
    const g = c.general, n = c.menu;
    const on = k => !!c[k].show;
    const logo = imagePath(g.logo, 'assets/logo.png');
    const banner = imagePath(c.donate.banner, 'assets/donation-banner.webp');
    const map = (list, fn) => (list || []).map(fn).join('');
    const heading = s => `<div class="heading">${s.eyebrow ? `<span class="eyebrow">${esc(s.eyebrow)}</span>` : ''}
        <h2>${esc(s.heading)}</h2>${s.intro ? `<p class="pre">${esc(s.intro)}</p>` : ''}</div>`;
    const section = (key, cls, body, id = key) => on(key) ? `<section class="${cls}" id="${id}"><div class="wrap">${heading(c[key])}${body(c[key])}</div></section>` : '';
    const cards = s => `<div class="cards">${map(s.items, i => `<article class="card">${i.icon ? `<div class="ico">${esc(i.icon)}</div>` : ''}<h3>${esc(i.title)}</h3><p class="pre">${esc(i.text)}</p></article>`)}</div>
        ${s.notice ? `<div class="notice pre">${esc(s.notice)}</div>` : ''}`;
    const link = (key, href, label, cls = '') => on(key) ? `<a class="${cls}" href="#${href}">${esc(label)}</a>` : '';
    const h = c.hero;
    // Menu buttons: [link target, section that must be visible, extra class]
    const buttons = {
        nav_home: ['home'], nav_about: ['about', 'about'], nav_mission: ['mission', 'mission'],
        nav_activities: ['activities', 'activities'], nav_journey: ['journey', 'journey'], nav_donate: ['donate', 'donate'],
        nav_contact: ['contact', 'address'], nav_contact_persons: ['contact-persons', 'contacts', 'donate-link'],
    };
    const saved = Array.isArray(n.order) ? n.order.filter(id => Object.hasOwn(buttons, id)) : [];
    const order = [...new Set([...saved, ...Object.keys(buttons)])];
    const menu = map(order, id => {
        const [href, key, cls = ''] = buttons[id];
        return !key || on(key) ? `<a class="${cls}" href="#${href}">${esc(n[id])}</a>` : '';
    });
    // Sections follow the menu order. Values stays after Services, the call-out box after History, FAQ stays last.
    const blocks = {
        nav_about: `${section('about', '', s => `<div class="about"><div class="logo-panel"><img src="${esc(logo)}" alt="${esc(g.site_name)} লোগো"></div><div class="copy"><h3>${esc(s.title)}</h3>
${map(String(s.body).split(/\n\s*\n/), p => `<p class="pre">${rich(p)}</p>`)}${s.motto ? `<div class="motto pre">${esc(s.motto)}</div>` : ''}</div></div>`)}`,
        nav_mission: `${section('mission', 'soft', cards)}`,
        nav_activities: `${section('activities', '', cards)}${section('values', 'soft', s => `<div class="values">${map(s.items, i => `<div class="value"><b>${esc(i.title)}</b><span>${esc(i.text)}</span></div>`)}</div>`)}`,
        nav_journey: `${section('journey', '', s => `<div class="timeline">${map(s.items, i => `<div class="timeitem"><div class="timeyear">${esc(i.year)}</div><div><h3>${esc(i.title)}</h3><p class="pre">${esc(i.text)}</p></div></div>`)}</div>`)}${on('callout') ? `<section class="soft"><div class="wrap"><div class="callout"><div><h2>${esc(c.callout.heading)}</h2><p class="pre">${esc(c.callout.text)}</p></div>${link('contacts', 'contact-persons', c.callout.button, 'btn white')}</div></div></section>` : ''}`,
        nav_donate: `${section('donate', 'donation-banner-section', s => `<div class="donation-banner-card"><img src="${esc(banner)}" alt="${esc(g.site_name)} — অনুদানের তথ্য" loading="lazy"></div>
<div class="cards accounts">${map(s.accounts, i => `<article class="card"><h3>${esc(i.method)}</h3><p><b>${esc(i.number)}</b></p><p class="pre">${esc(i.details)}</p></article>`)}</div>`)}`,
        nav_contact: `${section('address', 'soft', s => `<div class="contact-grid"><div class="contactbox"><h3>${esc(s.box_title)}</h3>${map(s.rows, i => `<div class="contactrow"><b>${esc(i.label)}:</b> ${esc(i.value)}</div>`)}</div></div>`, 'contact')}`,
        nav_contact_persons: `${section('contacts', '', s => `<div class="cards">${map(s.items, i => `<article class="card"><div class="ico">☎</div><h3>${esc(i.name)}</h3>${i.role ? `<p>${esc(i.role)}</p>` : ''}${i.phone ? `<p>ফোন: <a href="tel:${esc(tel(i.phone))}"><b>${esc(i.phone)}</b></a></p>` : ''}</article>`)}</div>`, 'contact-persons')}`,
    };
    const faq = `${section('faq', '', s => `<div class="faq">${map(s.items, i => `<details><summary>${esc(i.question)}</summary><p class="pre">${esc(i.answer)}</p></details>`)}</div>`)}`;

    return `<header><div class="wrap nav">
<a class="brand" href="#home"><img src="${esc(logo)}" alt="${esc(g.site_name)} লোগো"><span><strong>${esc(g.site_name)}</strong><small>${esc(g.tagline)}</small></span></a>
<button class="menu" id="menu" aria-label="মেনু খুলুন" aria-expanded="false">☰</button>
<nav class="links" id="links">${menu}</nav></div></header>
<main>
<section class="hero" id="home"><div class="wrap hero-grid"><div>
${h.badge ? `<span class="pill">${esc(h.badge)}</span>` : ''}<h1>${esc(h.title)}</h1><p class="subtitle">${esc(h.subtitle)}</p><p class="place">${esc(h.place)}</p>
<div class="actions">${link('about', 'about', h.button1, 'btn')}${link('donate', 'donate', h.button2, 'btn white')}</div>
</div><div class="hero-mark"><img src="${esc(logo)}" alt="${esc(g.site_name)}"></div></div></section>
${(h.facts || []).length ? `<div class="wrap trust-strip"><div class="quickfacts">${map(h.facts, i => `<div class="quickfact"><b>${esc(i.value)}</b><span>${esc(i.label)}</span></div>`)}</div></div>` : ''}
${order.map(id => blocks[id] || '').join('')}
${faq}
</main>
<footer><div class="wrap foot"><div class="footbrand"><img src="${esc(logo)}" alt=""><span><b>${esc(g.site_name)}</b><br><small>${esc(g.tagline)} · ${esc(g.motto_en)}</small></span></div>
<div class="copyright">© ${new Date().getFullYear()} ${esc(g.site_name)}। ${esc(g.copyright)}</div></div></footer>`;
}

fetch('content.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(c => {
        document.getElementById('app').innerHTML = page(c);
        document.title = c.general.page_title;
        const icon = imagePath(c.general.favicon, '');
        if (icon) document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(l => { l.href = icon; });
        const script = document.createElement('script');
        script.src = 'assets/site.js';
        document.body.appendChild(script);
        const target = location.hash && document.getElementById(location.hash.slice(1));
        if (target) target.scrollIntoView();
    })
    .catch(() => { document.getElementById('app').innerHTML = '<p style="text-align:center;padding:40px">তথ্য লোড করা যায়নি। পাতাটি আবার লোড করুন।</p>'; });
