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
    if (String(c.donate.intro).normalize() === 'সংগঠনের জন্য অনুদান পাঠানোর তথ্য নিচের ব্যানারে দেওয়া হয়েছে।'.normalize()) c.donate.intro = 'সংগঠনের জন্য অনুদান পাঠানোর তথ্য নিচে দেওয়া হয়েছে।';
    return c;
};
// Read straight from the repository, so new uploads show before GitHub Pages has updated.
const preview = path => `https://raw.githubusercontent.com/${encodeURIComponent(session.owner)}/${encodeURIComponent(session.repo)}/${encodeURIComponent(session.branch)}/${path}`;
// Shrinks large camera photos in the browser before uploading.
async function shrink(file, keepTransparency) {
    let image;
    try { image = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { throw new Error(`"${file.name}" could not be opened. Use a JPG, PNG or WEBP photo.`); }
    // A PNG logo stays a PNG, so its see-through background is kept.
    const png = keepTransparency && (file.type === 'image/png' || file.type === 'image/webp');
    const scale = Math.min(1, (png ? 800 : 1600) / Math.max(image.width, image.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
    const context = canvas.getContext('2d');
    if (!png) {
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const type = png ? 'image/png' : 'image/jpeg';
    return new Promise(done => canvas.toBlob(blob => done(new File([blob], png ? 'photo.png' : 'photo.jpg', { type })), type, 0.85));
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
// An optional English box under each text. Left empty, the built-in translation (or the Bangla) is shown.
function englishField(type, bangla, value, name) {
    const box = field('English', type, value, name + '_en');
    box.className = 'english';
    const key = String(bangla || '').replace(/\r/g, '').trim().normalize();
    const auto = Object.entries(EN).find(([text]) => text.normalize() === key)?.[1];
    box.querySelector('input,textarea').placeholder = auto ? 'Automatic: ' + auto : 'English text (optional)';
    return box;
}
const NO_ENGLISH = ['icon', 'number', 'phone', 'photo'];
// A photo inside a list item (for example a bKash QR code).
function photoField(label, path) {
    const box = el('div', { className: 'itemphoto' }, el('label', {}, label,
        el('input', { type: 'file', name: 'photo', accept: 'image/jpeg,image/png,image/webp' })));
    box.dataset.photo = path || '';
    if (path) box.append(el('img', { className: 'thumb', src: preview(path), alt: '' }),
        el('label', { className: 'check' }, el('input', { type: 'checkbox', name: 'remove_photo' }), ' Remove photo'));
    return box;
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
        ...Object.entries(fields).flatMap(([key, f]) => f[1] === 'photo' ? [photoField(f[0], item[key])] : [field(f[0], f[1], item[key], key),
            ...(NO_ENGLISH.includes(key) ? [] : [englishField(f[1], item[key], item[key + '_en'], key)])]));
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
            const look = el('details', { className: 'looks', open: key === 'address' }, el('summary', { textContent: 'Text style (applies to all items)' }),
                ...Object.entries(sub).filter(([, f]) => f[1] !== 'photo').map(([k, f]) => styleBar(`${name}.${k}`, styles[`${name}.${k}`], f[0])));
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
            if (type !== 'check' && type !== 'link') form.append(englishField(type, value, data[key][name + '_en'], name));
            // The browser tab title is plain text, so it has no style controls.
            if (type !== 'check' && type !== 'link' && name !== 'page_title') form.append(styleBar(name, styles[name]));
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
            out[name] = [...set.querySelectorAll('.item')].map(row => ({ photo: row.dataset.photo, caption: input(row, 'caption').value.trim(), caption_en: input(row, 'caption_en').value.trim() }));
            const files = [...input(set, name).files];
            if (files.length > 30) throw new Error('Add at most 30 photos at a time.');
            for (const [i, file] of files.entries()) {
                $('edit').querySelector('.savebar button').textContent = `Uploading ${i + 1} of ${files.length}…`;
                out[name].push({ photo: await uploadImage(await shrink(file)), caption: '' });
            }
        } else if (type === 'list') {
            out[name] = [];
            for (const item of form.querySelectorAll(`[data-list="${name}"] .item`)) {
                const row = {};
                for (const [k, f] of Object.entries(sub)) {
                    if (f[1] === 'photo') {
                        const box = item.querySelector('.itemphoto'), file = input(box, 'photo').files[0];
                        row[k] = input(box, 'remove_photo')?.checked ? '' : box.dataset.photo;
                        if (file) row[k] = await uploadImage(await shrink(file, true));
                        continue;
                    }
                    row[k] = input(item, k).value.trim();
                    const english = input(item, k + '_en')?.value.trim();
                    if (english) row[k + '_en'] = english;
                }
                if (Object.values(row).some(Boolean)) out[name].push(row);
            }
        } else if (type === 'check') {
            out[name] = input(form, name).checked ? '1' : '';
        } else if (type === 'image') {
            const file = input(form, name).files[0];
            out[name] = input(form, 'remove_' + name)?.checked ? '' : data[current][name] || '';
            if (file) out[name] = await uploadImage(file);
        } else {
            out[name] = input(form, name).value.trim();
            const english = input(form, name + '_en')?.value.trim();
            if (english) out[name + '_en'] = english;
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
        const before = [...(latest.json[key].photos || []), ...(latest.json[key].accounts || [])].map(p => p.photo).filter(Boolean);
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

// ---------- Fill missing English ----------
const needsEnglish = text => /[\u0985-\u09b9\u09ce\u09dc-\u09df]/.test(text);
const builtIn = new Set(Object.keys(EN).map(text => text.normalize()));
// Every Bangla text that would still show on the English site.
function missingEnglish(content) {
    const found = [];
    const check = (object, key) => {
        const text = String(object[key] || '').replace(/\r/g, '').trim();
        if (needsEnglish(text) && !String(object[key + '_en'] || '').trim() && !builtIn.has(text.normalize())) found.push({ object, key, text });
    };
    for (const [section, [, fields]] of Object.entries(SCHEMA)) {
        for (const [name, [, type, sub]] of Object.entries(fields)) {
            if (type === 'text' || type === 'area') check(content[section], name);
            if (type === 'list' || type === 'photos') {
                for (const item of content[section][name] || []) Object.keys(sub).filter(k => !NO_ENGLISH.includes(k)).forEach(k => check(item, k));
            }
        }
    }
    return found;
}
// The translation service accepts at most 500 bytes at a time.
function pieces(line) {
    const out = [''];
    for (const word of line.split(' ')) {
        const joined = out.at(-1) ? out.at(-1) + ' ' + word : word;
        if (new TextEncoder().encode(joined).length <= 450) out[out.length - 1] = joined;
        else out.push(word);
    }
    return out.filter(Boolean);
}
async function translate(text) {
    const lines = [];
    for (const line of text.replaceAll('**', '').split('\n')) {
        const parts = [];
        for (const piece of pieces(line.trim())) {
            const response = await fetch('https://api.mymemory.translated.net/get?langpair=bn%7Cen&q=' + encodeURIComponent(piece));
            const result = response.ok ? await response.json() : null;
            const english = result?.responseData?.translatedText;
            if (Number(result?.responseStatus) !== 200 || result.quotaFinished || !english || /MYMEMORY WARNING/i.test(english)) {
                throw new Error('The free translation service did not answer or reached its daily limit.');
            }
            const box = document.createElement('textarea');
            box.innerHTML = english;
            parts.push(box.value);
        }
        lines.push(parts.join(' '));
    }
    return lines.join('\n');
}
$('translate').onclick = async () => {
    if (busy) return;
    if (dirty) return message('Save your changes first.', true);
    busy = true;
    const button = $('translate');
    button.disabled = true;
    try {
        const latest = await readContent();
        const list = missingEnglish(latest.json);
        if (!list.length) {
            message('Nothing is missing. Every text already has English.');
        } else {
            let done = 0, problem = '';
            try {
                for (const entry of list) {
                    button.textContent = `Translating ${done + 1} of ${list.length}…`;
                    entry.object[entry.key + '_en'] = await translate(entry.text);
                    done++;
                }
            } catch (error) {
                problem = error.message;
            }
            if (done) {
                await writeFile('content.json', new TextEncoder().encode(JSON.stringify(latest.json, null, 2) + '\n'), 'Add English text', latest.sha);
                data = latest.json;
                showSection(current);
            }
            message(problem ? `${done} of ${list.length} texts translated. ${problem} Try again later.` : `${done} texts translated. Please check names and spellings in the English boxes.`, !!problem);
        }
    } catch (error) {
        message(error.message, true);
    }
    button.disabled = false;
    button.textContent = 'Fill missing English';
    busy = false;
};

// ---------- Login ----------
// The token is stored on this device only, encrypted with the admin password. It is never put in the repository.
const VAULT = 'ps_vault:' + location.pathname;
const bytesOf = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
async function keyFor(password, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(login, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(password, salt), new TextEncoder().encode(JSON.stringify(login)));
    localStorage.setItem(VAULT, JSON.stringify({ salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(sealed)) }));
}
async function unlock(password) {
    const vault = JSON.parse(localStorage.getItem(VAULT));
    try {
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytesOf(vault.iv) }, await keyFor(password, bytesOf(vault.salt)), bytesOf(vault.data));
        return JSON.parse(new TextDecoder().decode(plain));
    } catch {
        throw new Error('Wrong password.');
    }
}
async function start(login) {
    session = login;
    const [user, repo, content] = await Promise.all([api('/user'), api(repoPath()), readContent()]);
    if (!repo.permissions?.push) throw new Error('This account cannot edit that repository.');
    data = content.json;
    sessionStorage.setItem(STORE, JSON.stringify(session));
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
    sessionStorage.removeItem(STORE);
    $('loginError').textContent = error.message;
    $('loginError').hidden = false;
}
function showLogin() {
    const hasVault = !!localStorage.getItem(VAULT);
    $('unlockForm').hidden = !hasVault;
    $('setupForm').hidden = hasVault;
}
// Runs one login attempt at a time.
function attempt(form, work) {
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = form.querySelector('button.primary');
        button.disabled = true;
        $('loginError').hidden = true;
        try { await work(form.elements); form.reset(); } catch (error) { failed(error); }
        button.disabled = false;
    });
}
attempt($('unlockForm'), async f => start(await unlock(f.password.value)));
attempt($('setupForm'), async f => {
    if (f.password.value !== f.password2.value) throw new Error('The two passwords do not match.');
    const login = { owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim(), token: f.token.value.trim() };
    const password = f.password.value;
    // Check the token first, then save it before the panel opens.
    session = login;
    await api(repoPath());
    await lock(login, password);
    showLogin();
    await start(login);
});
$('reset').onclick = () => {
    if (!confirm('Remove the saved login from this device and set it up again with a token?')) return;
    localStorage.removeItem(VAULT);
    showLogin();
    fillRepository();
};
$('logout').onclick = () => {
    sessionStorage.removeItem(STORE);
    location.reload();
};

// Fill in the repository from an address like username.github.io/repository/admin/
function fillRepository() {
    if (!location.hostname.endsWith('.github.io')) return;
    const f = $('setupForm').elements;
    const first = location.pathname.split('/')[1];
    f.owner.value = location.hostname.split('.')[0];
    f.repo.value = first && first !== 'admin' ? first : location.hostname;
}
// Older versions could keep the token unencrypted on the device. Remove it.
localStorage.removeItem(STORE);
showLogin();
fillRepository();
const active = sessionStorage.getItem(STORE);
if (active) start(JSON.parse(active)).catch(failed);
