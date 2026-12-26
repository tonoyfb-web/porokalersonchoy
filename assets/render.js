// Builds the public page from content.json. All text is escaped before it is shown.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const imagePath = (value, fallback) => /^uploads\/[a-f0-9]{24}\.(jpg|png|webp|gif)$/.test(value || '') ? value : fallback;
const tel = phone => {
    const t = String(phone).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9+]/g, '');
    return t.startsWith('01') ? '+88' + t : t;
};
const rich = v => esc(v).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

// Applies the size / bold / underline chosen in the admin panel. Only these fixed values are accepted.
function styled(style, html) {
    if (!style || !html) return html;
    const css = [];
    const size = Number(style.size);
    if (size >= 60 && size <= 200 && size !== 100) css.push(`font-size:${size / 100}em`);
    if (style.bold === 'bold') css.push('font-weight:900');
    if (style.bold === 'normal') css.push('font-weight:400');
    if (style.underline) css.push('text-decoration:underline');
    return css.length ? `<x-t style="${css.join(';')}">${html}</x-t>` : html;
}

// Used when content.json was saved before the gallery existed.
const withGallery = c => {
    c.gallery = { show: '1', eyebrow: 'ফটো গ্যালারি', heading: 'গ্যালারি', intro: 'আমাদের সংগঠনের কিছু মুহূর্ত।', photos: [], ...c.gallery };
    c.menu.nav_gallery ??= 'গ্যালারি';
    if (String(c.donate.intro).normalize() === 'সংগঠনের জন্য অনুদান পাঠানোর তথ্য নিচের ব্যানারে দেওয়া হয়েছে।'.normalize()) c.donate.intro = 'সংগঠনের জন্য অনুদান পাঠানোর তথ্য নিচে দেওয়া হয়েছে।';
    return c;
};
// Saved menu order; a gallery button that was never placed goes just before Donation.
const fullOrder = (saved, all) => {
    const order = saved.filter(id => all.includes(id));
    if (order.length && !order.includes('nav_gallery')) {
        const at = order.indexOf('nav_donate');
        order.splice(at < 0 ? order.length : at, 0, 'nav_gallery');
    }
    return [...new Set([...order, ...all])];
};

// ---------- Language ----------
const lang = (() => {
    const asked = new URLSearchParams(location.search).get('lang');
    let saved = null;
    try { saved = localStorage.getItem('ps_lang'); } catch {}
    return (asked || saved) === 'en' ? 'en' : 'bn';
})();
// The same Bangla letter can be typed two ways, so compare normalised text.
const ENGLISH = new Map(Object.entries(EN).map(([bangla, english]) => [bangla.normalize(), english]));
const L = text => lang === 'en' ? ENGLISH.get(text.normalize()) || text : text;
// English: the text typed in the admin panel, else the built-in translation, else the Bangla text.
function toEnglish(value) {
    if (Array.isArray(value)) return value.map(toEnglish);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([k, v]) =>
            [k, k === '_style' ? v : value[k + '_en'] || toEnglish(v)]));
    }
    if (typeof value !== 'string') return value;
    const key = value.replace(/\r/g, '').trim().normalize();
    if (ENGLISH.has(key)) return ENGLISH.get(key);
    // Phone and account numbers only need their digits changed.
    return /^[০-৯0-9 +\-()]+$/.test(key) ? key.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)) : value;
}

// Turns what was typed in the admin panel into a safe web address, or '' if it is not valid.
const toDigits = v => String(v).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
function socialUrl(kind, value) {
    let text = String(value || '').trim();
    if (!text) return '';
    if (kind === 'whatsapp' && /^\+?[\d০-৯\s()-]+$/.test(text)) {
        let number = toDigits(text).replace(/\D/g, '');
        if (number.startsWith('01')) number = '88' + number;
        return number.length >= 10 ? 'https://wa.me/' + number : '';
    }
    if (!/^[a-z]+:/i.test(text)) text = 'https://' + text;
    try {
        const url = new URL(text);
        const hosts = kind === 'facebook' ? /(^|\.)(facebook\.com|fb\.com|fb\.me)$/ : /^(wa\.me|(api\.|chat\.|www\.)?whatsapp\.com)$/;
        return url.protocol === 'https:' && hosts.test(url.hostname) ? url.href : '';
    } catch {
        return '';
    }
}
function socialIcons(g) {
    const links = [['facebook', 'Facebook'], ['whatsapp', 'WhatsApp']]
        .map(([kind, name]) => [kind, name, socialUrl(kind, g[kind])])
        .filter(([, , url]) => url);
    return links.length ? `<div class="social">${links.map(([kind, name, url]) => `<a class="${kind}" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}" title="${name}"><img src="assets/${kind}.svg" alt=""></a>`).join('')}</div>` : '';
}

function page(c) {
    // t: one field of a section. li: one field of a list item, styled the same for every item.
    const t = (s, f, html) => styled((c[s]._style || {})[f], html ?? esc(c[s][f]));
    const li = (s, list, f, value) => styled((c[s]._style || {})[`${list}.${f}`], esc(value));
    const g = c.general, n = c.menu;
    const on = k => !!c[k].show;
    const logo = imagePath(g.logo, 'assets/logo.png');
    const map = (list, fn) => (list || []).map(fn).join('');
    const heading = k => `<div class="heading">${c[k].eyebrow ? `<span class="eyebrow">${t(k, 'eyebrow')}</span>` : ''}
        <h2>${t(k, 'heading')}</h2>${c[k].intro ? `<p class="pre">${t(k, 'intro')}</p>` : ''}</div>`;
    const section = (key, cls, body, id = key) => on(key) ? `<section class="${cls}" id="${id}"><div class="wrap">${heading(key)}${body(c[key], key)}</div></section>` : '';
    const cards = (s, k) => `<div class="cards">${map(s.items, i => `<article class="card">${i.icon ? `<div class="ico">${li(k, 'items', 'icon', i.icon)}</div>` : ''}<h3>${li(k, 'items', 'title', i.title)}</h3><p class="pre">${li(k, 'items', 'text', i.text)}</p></article>`)}</div>
        ${s.notice ? `<div class="notice pre">${t(k, 'notice')}</div>` : ''}`;
    const link = (key, href, label, cls = '') => on(key) ? `<a class="${cls}" href="#${href}">${label}</a>` : '';
    const h = c.hero;
    // Menu buttons: [link target, section that must be visible, extra class]
    const buttons = {
        nav_home: ['home'], nav_about: ['about', 'about'], nav_mission: ['mission', 'mission'],
        nav_activities: ['activities', 'activities'], nav_journey: ['journey', 'journey'],
        nav_gallery: ['gallery', 'gallery'], nav_donate: ['donate', 'donate'],
        nav_contact: ['contact', 'address'], nav_contact_persons: ['contact-persons', 'contacts', 'donate-link'],
    };
    const saved = Array.isArray(n.order) ? n.order : [];
    const order = fullOrder(saved, Object.keys(buttons));
    const menu = map(order, id => {
        const [href, key, cls = ''] = buttons[id];
        return !key || on(key) ? `<a class="${cls}" href="#${href}">${t('menu', id)}</a>` : '';
    });
    // Sections follow the menu order. Values stays after Services, the call-out box after History, FAQ stays last.
    const blocks = {
        nav_about: `${section('about', '', s => `<div class="about"><div class="logo-panel"><img src="${esc(logo)}" alt="${esc(g.site_name)} ${L('লোগো')}"></div><div class="copy"><h3>${t('about', 'title')}</h3>
${map(String(s.body).split(/\n\s*\n/), p => `<p class="pre">${t('about', 'body', rich(p))}</p>`)}${s.motto ? `<div class="motto pre">${t('about', 'motto')}</div>` : ''}</div></div>`)}`,
        nav_mission: `${section('mission', 'soft', cards)}`,
        nav_activities: `${section('activities', '', cards)}${section('values', 'soft', s => `<div class="values">${map(s.items, i => `<div class="value"><b>${li('values', 'items', 'title', i.title)}</b><span>${li('values', 'items', 'text', i.text)}</span></div>`)}</div>`)}`,
        nav_journey: `${section('journey', '', s => `<div class="timeline">${map(s.items, i => `<div class="timeitem"><div class="timeyear">${li('journey', 'items', 'year', i.year)}</div><div><h3>${li('journey', 'items', 'title', i.title)}</h3><p class="pre">${li('journey', 'items', 'text', i.text)}</p></div></div>`)}</div>`)}${on('callout') ? `<section class="soft"><div class="wrap"><div class="callout"><div><h2>${t('callout', 'heading')}</h2><p class="pre">${t('callout', 'text')}</p></div>${link('contacts', 'contact-persons', t('callout', 'button'), 'btn white')}</div></div></section>` : ''}`,
        nav_gallery: section('gallery', '', s => {
            const photos = (s.photos || []).filter(p => imagePath(p.photo, ''));
            return photos.length ? `<div class="gallery">${map(photos, p => `<figure><a href="${esc(p.photo)}"><img src="${esc(p.photo)}" alt="${esc(p.caption)}" loading="lazy"></a>${p.caption ? `<figcaption>${li('gallery', 'photos', 'caption', p.caption)}</figcaption>` : ''}</figure>`)}</div>
<dialog class="lightbox" data-close="${L('বন্ধ করুন')}"><button type="button" class="close" aria-label="${L('বন্ধ করুন')}">×</button>
<button type="button" class="arrow prev" aria-label="${L('আগের ছবি')}">‹</button><figure><img alt=""><figcaption></figcaption></figure>
<button type="button" class="arrow next" aria-label="${L('পরের ছবি')}">›</button></dialog>`
                : `<p class="empty-banner">${L('শীঘ্রই ছবি যুক্ত করা হবে।')}</p>`;
        }),
        nav_donate: `${section('donate', 'donation-banner-section', s => (s.accounts || []).length
            ? `<div class="cards accounts">${map(s.accounts, i => `<article class="card">${imagePath(i.photo, '') ? `<a class="account-photo" href="${esc(i.photo)}"><img src="${esc(i.photo)}" alt="${esc(i.method)}" loading="lazy"></a>` : ''}<h3>${li('donate', 'accounts', 'method', i.method)}</h3><p><b>${li('donate', 'accounts', 'number', i.number)}</b></p><p class="pre">${li('donate', 'accounts', 'details', i.details)}</p></article>`)}</div>
            <dialog class="lightbox single" id="accountbox"><button type="button" class="close" aria-label="${L('বন্ধ করুন')}">×</button><figure><img alt=""></figure></dialog>`
            : `<p class="empty-banner">${L('অনুদানের তথ্য শীঘ্রই যুক্ত করা হবে।')}</p>`)}`,
        nav_contact: `${section('address', 'soft', s => `<div class="address-card"><div class="address-top"><img src="${esc(logo)}" alt=""><h3>${s.box_title ? t('address', 'box_title') : t('general', 'site_name')}</h3></div>
<dl class="address-grid">${map(s.rows, i => `<div><dt>${li('address', 'rows', 'label', i.label)}</dt><dd>${li('address', 'rows', 'value', i.value)}</dd></div>`)}</dl></div>`, 'contact')}`,
        nav_contact_persons: `${section('contacts', '', s => `<div class="cards">${map(s.items, i => `<article class="card"><div class="ico">☎</div><h3>${li('contacts', 'items', 'name', i.name)}</h3>${i.role ? `<p>${li('contacts', 'items', 'role', i.role)}</p>` : ''}${i.phone ? `<p>${L('ফোন')}: <a href="tel:${esc(tel(i.phone))}"><b>${li('contacts', 'items', 'phone', i.phone)}</b></a></p>` : ''}</article>`)}</div>`, 'contact-persons')}`,
    };
    const faq = `${section('faq', '', s => `<div class="faq">${map(s.items, i => `<details><summary>${li('faq', 'items', 'question', i.question)}</summary><p class="pre">${li('faq', 'items', 'answer', i.answer)}</p></details>`)}</div>`)}`;

    return `<header><div class="wrap nav">
<a class="brand" href="#home"><img src="${esc(logo)}" alt="${esc(g.site_name)} ${L('লোগো')}"><span><strong>${t('general', 'site_name')}</strong><small>${t('general', 'tagline')}</small></span></a>
<button type="button" class="lang" id="lang">${lang === 'en' ? 'বাংলা' : 'English'}</button>
<button class="menu" id="menu" aria-label="${L('মেনু খুলুন')}" aria-expanded="false">☰</button>
<nav class="links" id="links">${menu}</nav></div></header>
<main>
<section class="hero" id="home"><div class="wrap hero-grid"><div>
${h.badge ? `<span class="pill">${t('hero', 'badge')}</span>` : ''}<h1>${t('hero', 'title')}</h1><p class="subtitle">${t('hero', 'subtitle')}</p><p class="place">${t('hero', 'place')}</p>
<div class="actions">${link('about', 'about', t('hero', 'button1'), 'btn')}${link('donate', 'donate', t('hero', 'button2'), 'btn white')}${socialIcons(g)}</div>
</div><div class="hero-mark"><img src="${esc(logo)}" alt="${esc(g.site_name)}"></div></div></section>
${(h.facts || []).length ? `<div class="wrap trust-strip"><div class="quickfacts">${map(h.facts, i => `<div class="quickfact"><b>${li('hero', 'facts', 'value', i.value)}</b><span>${li('hero', 'facts', 'label', i.label)}</span></div>`)}</div></div>` : ''}
${order.map(id => blocks[id] || '').join('')}
${faq}
</main>
<footer><div class="wrap foot"><div class="footbrand"><img src="${esc(logo)}" alt=""><span><b>${t('general', 'site_name')}</b><br><small>${t('general', 'tagline')} <span class="motto-en">· ${t('general', 'motto_en')}</span></small></span>${socialIcons(g)}</div>
<div class="copyright">© ${new Date().getFullYear()} ${t('general', 'site_name')}${lang === 'en' ? '.' : '।'} ${t('general', 'copyright')}</div></div></footer>`;
}

if (lang === 'en') document.querySelector('#app p').textContent = 'Loading…';

fetch('content.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(json => {
        const c = lang === 'en' ? toEnglish(withGallery(json)) : withGallery(json);
        document.documentElement.lang = lang;
        document.getElementById('app').innerHTML = page(c);
        document.title = c.general.page_title;
        const icon = imagePath(c.general.favicon, '');
        if (icon) document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(l => { l.href = icon; });
        document.getElementById('lang').onclick = () => {
            const next = lang === 'en' ? 'bn' : 'en';
            try { localStorage.setItem('ps_lang', next); } catch {}
            const url = new URL(location.href);
            url.searchParams.set('lang', next);
            location.assign(url);
        };
        const script = document.createElement('script');
        script.src = 'assets/site.js';
        document.body.appendChild(script);
        const target = location.hash && document.getElementById(location.hash.slice(1));
        if (target) target.scrollIntoView();
    })
    .catch(() => {
        const text = lang === 'en' ? 'Could not load the information. Please reload the page.' : 'তথ্য লোড করা যায়নি। পাতাটি আবার লোড করুন।';
        document.getElementById('app').innerHTML = `<p style="text-align:center;padding:40px">${text}</p>`;
    });
