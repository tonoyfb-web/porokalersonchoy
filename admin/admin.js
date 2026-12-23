const $ = id => document.getElementById(id);
const STORE = 'ps_login:' + location.pathname;
let session = null, data = null, current = 'general', dirty = false, busy = false;

// ---------- GitHub ----------
async function api(path, options = {}) {
    const response = await fetch('https://api.github.com' + path, {
        ...options, cache: 'no-store',
        headers: { Authorization: 'Bearer ' + session.token, Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) {
        const messages = {
            401: 'The token is wrong or has expired.',
            403: 'GitHub refused. Check that the token has "Contents: Read and write".',
            404: 'Not found. Check the username, repository, branch and token access.',
            409: 'The repository changed while saving. Please press Save again.',
        };
        throw new Error(messages[response.status] || 'GitHub error ' + response.status);
    }
    return response.json();
}
const repoPath = () => `/repos/${encodeURIComponent(session.owner)}/${encodeURIComponent(session.repo)}`;
const toBase64 = bytes => {
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
};
// Used when content.json was saved before the gallery existed.
const withGallery = c => {
    c.gallery = { show: '1', eyebrow: 'ফটো গ্যালারি', heading: 'গ্যালারি', intro: 'আমাদের সংগঠনের কিছু মুহূর্ত।', photos: [], ...c.gallery };
    c.menu.nav_gallery ??= 'গ্যালারি';
    return c;
};
// Read straight from the repository, so new uploads show before GitHub Pages has updated.
const preview = path => `https://raw.githubusercontent.com/${encodeURIComponent(session.owner)}/${encodeURIComponent(session.repo)}/${encodeURIComponent(session.branch)}/${path}`;
// Shrinks large camera photos in the browser before uploading.
async function shrink(file) {
    let image;
    try { image = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { throw new Error(`"${file.name}" could not be opened. Use a JPG, PNG or WEBP photo.`); }
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return new Promise(done => canvas.toBlob(blob => done(new File([blob], 'photo.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.85));
}
// Removes the file of a deleted photo, unless something else still uses it.
async function deleteUnused(paths) {
    const used = JSON.stringify(data);
    let failed = 0;
    for (const path of paths) {
        if (!/^uploads\/[a-f0-9]{24}\.(jpg|png|webp|gif)$/.test(path) || used.includes(path)) continue;
        try {
            const file = await api(`${repoPath()}/contents/${path}?ref=${encodeURIComponent(session.branch)}`);
            await api(`${repoPath()}/contents/${path}`, { method: 'DELETE', body: JSON.stringify({ message: 'Delete photo', sha: file.sha, branch: session.branch }) });
        } catch { failed++; }
    }
    return failed;
}
async function readContent() {
    const file = await api(`${repoPath()}/contents/content.json?ref=${encodeURIComponent(session.branch)}`);
    const bytes = Uint8Array.from(atob(file.content.replace(/\n/g, '')), c => c.charCodeAt(0));
    return { json: withGallery(JSON.parse(new TextDecoder().decode(bytes))), sha: file.sha };
}
function writeFile(path, bytes, message, sha) {
    return api(`${repoPath()}/contents/${path}`, {
        method: 'PUT',
        body: JSON.stringify({ message, content: toBase64(bytes), branch: session.branch, sha }),
    });
}
async function uploadImage(file) {
    const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
    if (!types[file.type] || file.size > 2 * 1024 * 1024) throw new Error('Use a JPG, PNG, WEBP or GIF image under 2 MB.');
    const name = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    const path = `uploads/${name}.${types[file.type]}`;
    await writeFile(path, new Uint8Array(await file.arrayBuffer()), 'Upload image');
    return path;
}

// ---------- Form ----------
const MENU = ['nav_home', 'nav_about', 'nav_mission', 'nav_activities', 'nav_journey', 'nav_gallery', 'nav_donate', 'nav_contact', 'nav_contact_persons'];
// Saved order first; any button missing from it goes at the end.
const menuOrder = saved => {
    const order = (Array.isArray(saved) ? saved : []).filter(id => MENU.includes(id));
    if (order.length && !order.includes('nav_gallery')) {
        const at = order.indexOf('nav_donate');
        order.splice(at < 0 ? order.length : at, 0, 'nav_gallery');
    }
    return [...new Set([...order, ...MENU])];
};
function photoItem(item) {
    const row = listItem({ caption: ['Caption (optional)', 'text'] }, item);
    row.dataset.photo = item.photo;
    row.querySelector('.tools').after(el('img', { className: 'thumb', src: preview(item.photo), alt: '' }));
    return row;
}
function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
}
function field(label, type, value, name) {
    if (type === 'check') return el('label', { className: 'check' }, el('input', { type: 'checkbox', name, checked: !!value }), ' ' + label);
    const input = type === 'area' ? el('textarea', { rows: 3 }) : el('input', { type: 'text' });
    input.name = name;
    input.value = value || '';
    return el('label', {}, label, input);
}
// Size, bold and underline controls for one field.
function styleBar(key, style = {}, label = 'Text style') {
    let size = Number(style.size) || 100;
    const percent = el('output', { textContent: size + '%' });
    const bar = el('div', { className: 'fmt' }, el('span', { textContent: label }));
    bar.dataset.key = key;
    const resize = step => () => {
        size = Math.min(200, Math.max(60, size + step));
        percent.textContent = size + '%';
        bar.dataset.size = size;
        dirty = true;
    };
    bar.dataset.size = size;
    const smaller = el('button', { type: 'button', textContent: 'A−', title: 'Smaller', onclick: resize(-10) });
    const bigger = el('button', { type: 'button', textContent: 'A+', title: 'Bigger', onclick: resize(10) });
    const bold = el('select', { ariaLabel: 'Bold' },
        el('option', { value: '', textContent: 'Original weight' }),
        el('option', { value: 'bold', textContent: 'Bold' }),
        el('option', { value: 'normal', textContent: 'Not bold' }));
    bold.value = style.bold || '';
    const underline = el('input', { type: 'checkbox', checked: !!style.underline });
    bar.append(smaller, percent, bigger, bold, el('label', {}, underline, el('u', { textContent: 'Underline' })));
    return bar;
}
const collectStyles = form => Object.fromEntries([...form.querySelectorAll('.fmt')]
    .map(bar => [bar.dataset.key, {
        size: Number(bar.dataset.size),
        bold: bar.querySelector('select').value,
        underline: bar.querySelector('input').checked,
    }])
    .filter(([, s]) => s.size !== 100 || s.bold || s.underline));
function listItem(fields, item) {
    const button = (text, move, className = '') => {
        const b = el('button', { type: 'button', textContent: text, className });
        b.dataset.move = move;
        return b;
    };
    return el('div', { className: 'item' },
        el('div', { className: 'tools' }, button('↑', 'up'), button('↓', 'down'), button('Delete', 'remove', 'danger')),
        ...Object.entries(fields).map(([key, f]) => field(f[0], f[1], item[key], key)));
}
function showSection(key) {
    current = key;
    dirty = false;
    const [title, fields] = SCHEMA[key];
    $('title').textContent = title;
    $('message').hidden = true;
    const form = $('edit');
    form.replaceChildren();
    const styles = data[key]._style || {};
    for (const [name, [label, type, sub]] of Object.entries(fields)) {
        const value = data[key][name];
        if (type === 'order') {
            const items = el('div', { className: 'items' }, ...menuOrder(value).map(id => {
                const row = el('div', { className: 'item order' }, el('b', { textContent: data.menu[id] || id }));
                for (const [text, move] of [['↑', 'up'], ['↓', 'down']]) {
                    const b = el('button', { type: 'button', textContent: text, ariaLabel: 'Move ' + move });
                    b.dataset.move = move;
                    row.append(b);
                }
                row.dataset.id = id;
                return row;
            }));
            const set = el('fieldset', {}, el('legend', { textContent: label }), items);
            set.dataset.order = name;
            form.append(set);
        } else if (type === 'photos') {
            const items = el('div', { className: 'items photos' }, ...(value || []).map(photoItem));
            const picker = el('input', { type: 'file', name, multiple: true, accept: 'image/jpeg,image/png,image/webp' });
            const set = el('fieldset', {}, el('legend', { textContent: label }),
                el('label', {}, 'Add photos (you can select many), then press Save', picker),
                styleBar('photos.caption', styles['photos.caption'], 'Caption style'), items);
            set.dataset.photos = name;
            form.append(set);
        } else if (type === 'list') {
            const items = el('div', { className: 'items' }, ...(value || []).map(item => listItem(sub, item)));
            const add = el('button', { type: 'button', textContent: '+ Add new' });
            add.onclick = () => { items.append(listItem(sub, {})); dirty = true; };
            const look = el('details', { className: 'looks' }, el('summary', { textContent: 'Text style (applies to all items)' }),
                ...Object.entries(sub).map(([k, f]) => styleBar(`${name}.${k}`, styles[`${name}.${k}`], f[0])));
            const set = el('fieldset', {}, el('legend', { textContent: label }), look, items, add);
            set.dataset.list = name;
            form.append(set);
        } else if (type === 'image') {
            const box = el('div', { className: 'box' }, el('label', {}, label + ' (max 2 MB)',
                el('input', { type: 'file', name, accept: 'image/jpeg,image/png,image/webp,image/gif' })));
            if (value) box.append(el('img', { src: preview(value), alt: '' }),
                el('label', { className: 'check' }, el('input', { type: 'checkbox', name: 'remove_' + name }), ' Remove and use the original'));
            form.append(box);
        } else {
            form.append(field(label, type, value, name));
            // The browser tab title is plain text, so it has no style controls.
            if (type !== 'check' && name !== 'page_title') form.append(styleBar(name, styles[name]));
        }
    }
    form.append(el('div', { className: 'savebar' }, el('button', { className: 'primary', textContent: 'Save changes' })));
    for (const tab of $('tabs').children) tab.classList.toggle('active', tab.dataset.key === key);
}
async function collect() {
    const form = $('edit'), out = {};
    const input = (root, name) => root.querySelector(`[name="${name}"]`);
    for (const [name, [, type, sub]] of Object.entries(SCHEMA[current][1])) {
        if (type === 'order') {
            out[name] = [...form.querySelectorAll(`[data-order="${name}"] .item`)].map(row => row.dataset.id);
        } else if (type === 'photos') {
            const set = form.querySelector(`[data-photos="${name}"]`);
            out[name] = [...set.querySelectorAll('.item')].map(row => ({ photo: row.dataset.photo, caption: input(row, 'caption').value.trim() }));
            const files = [...input(set, name).files];
            if (files.length > 30) throw new Error('Add at most 30 photos at a time.');
            for (const [i, file] of files.entries()) {
                $('edit').querySelector('.savebar button').textContent = `Uploading ${i + 1} of ${files.length}…`;
                out[name].push({ photo: await uploadImage(await shrink(file)), caption: '' });
            }
        } else if (type === 'list') {
            out[name] = [...form.querySelectorAll(`[data-list="${name}"] .item`)]
                .map(item => Object.fromEntries(Object.keys(sub).map(k => [k, input(item, k).value.trim()])))
                .filter(item => Object.values(item).some(Boolean));
        } else if (type === 'check') {
            out[name] = input(form, name).checked ? '1' : '';
        } else if (type === 'image') {
            const file = input(form, name).files[0];
            out[name] = input(form, 'remove_' + name)?.checked ? '' : data[current][name] || '';
            if (file) out[name] = await uploadImage(file);
        } else {
            out[name] = input(form, name).value.trim();
        }
    }
    const styles = collectStyles(form);
    if (Object.keys(styles).length) out._style = styles;
    return out;
}
function message(text, error) {
    const box = $('message');
    box.textContent = text;
    box.className = 'flash' + (error ? ' error' : '');
    box.hidden = false;
    box.scrollIntoView({ block: 'center' });
}

$('edit').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    const button = $('edit').querySelector('.savebar button'), key = current;
    button.disabled = true;
    button.textContent = 'Saving…';
    try {
        const latest = await readContent();
        if (JSON.stringify(latest.json[key]) !== JSON.stringify(data[key])) {
            throw new Error('This section was changed somewhere else. Copy your edits, reload the page and try again.');
        }
        const before = (latest.json[key].photos || []).map(p => p.photo);
        latest.json[key] = await collect();
        await writeFile('content.json', new TextEncoder().encode(JSON.stringify(latest.json, null, 2) + '\n'), `Update ${key}`, latest.sha);
        data = latest.json;
        showSection(key);
        const failed = await deleteUnused(before);
        message('Saved. The website updates in a few minutes.' + (failed ? ` ${failed} deleted photo file(s) are still in the uploads folder.` : ''));
    } catch (error) {
        message(error.message, true);
        button.disabled = false;
        button.textContent = 'Save changes';
    }
    busy = false;
});
$('edit').addEventListener('input', () => { dirty = true; });
$('edit').addEventListener('click', event => {
    const move = event.target.dataset.move, item = event.target.closest('.item');
    if (!move || !item) return;
    if (move === 'up' && item.previousElementSibling) item.previousElementSibling.before(item);
    else if (move === 'down' && item.nextElementSibling) item.nextElementSibling.after(item);
    else if (move === 'remove' && confirm('Delete this item? It is removed when you press Save.')) item.remove();
    else return;
    dirty = true;
});
window.addEventListener('beforeunload', event => { if (dirty) event.preventDefault(); });

// ---------- Login ----------
async function start(login, remember) {
    session = login;
    const [user, repo, content] = await Promise.all([api('/user'), api(repoPath()), readContent()]);
    if (!repo.permissions?.push) throw new Error('This account cannot edit that repository.');
    data = content.json;
    if (remember !== undefined) (remember ? localStorage : sessionStorage).setItem(STORE, JSON.stringify(session));
    $('who').replaceChildren(el('img', { src: user.avatar_url, alt: '' }), 'Admin · ' + (user.name || user.login));
    $('tabs').replaceChildren(...Object.entries(SCHEMA).map(([key, [title]]) => {
        const tab = el('a', { href: '#' + key, textContent: title });
        tab.dataset.key = key;
        tab.onclick = event => {
            event.preventDefault();
            if (!busy && (!dirty || confirm('Leave without saving your changes?'))) showSection(key);
        };
        return tab;
    }));
    $('login').hidden = true;
    $('panel').hidden = false;
    showSection('general');
}
function failed(error) {
    localStorage.removeItem(STORE);
    sessionStorage.removeItem(STORE);
    $('loginError').textContent = error.message;
    $('loginError').hidden = false;
}
$('loginForm').addEventListener('submit', event => {
    event.preventDefault();
    const f = event.target.elements;
    $('loginError').hidden = true;
    start({ owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim(), token: f.token.value.trim() }, f.remember.checked).catch(failed);
});
$('logout').onclick = () => {
    localStorage.removeItem(STORE);
    sessionStorage.removeItem(STORE);
    location.reload();
};

// Fill in the repository from an address like username.github.io/repository/admin/
if (location.hostname.endsWith('.github.io')) {
    const f = $('loginForm').elements;
    const first = location.pathname.split('/')[1];
    f.owner.value = location.hostname.split('.')[0];
    f.repo.value = first && first !== 'admin' ? first : location.hostname;
}
const saved = sessionStorage.getItem(STORE) || localStorage.getItem(STORE);
if (saved) start(JSON.parse(saved)).catch(failed);
