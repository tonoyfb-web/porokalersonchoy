const menu = document.getElementById('menu');
const links = document.getElementById('links');

menu.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? '×' : '☰';
});

links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
        links.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
        menu.textContent = '☰';
    });
});

// ---------- Gallery: in-page photo viewer ----------
const grid = document.querySelector('.gallery');
if (grid) {
    const box = document.querySelector('.lightbox');
    const photos = [...grid.querySelectorAll('figure')];
    let index = 0, startX = null;
    const show = i => {
        index = (i + photos.length) % photos.length;
        const source = photos[index].querySelector('img');
        const big = box.querySelector('img');
        big.src = source.getAttribute('src');
        big.alt = source.alt;
        const caption = photos[index].querySelector('figcaption');
        box.querySelector('figcaption').textContent = `${caption ? caption.textContent + ' · ' : ''}${index + 1} / ${photos.length}`;
    };
    photos.forEach((figure, i) => figure.querySelector('a').addEventListener('click', event => {
        event.preventDefault();
        show(i);
        box.showModal();
        document.body.style.overflow = 'hidden';
    }));
    box.querySelector('.prev').onclick = () => show(index - 1);
    box.querySelector('.next').onclick = () => show(index + 1);
    box.querySelector('.close').onclick = () => box.close();
    box.addEventListener('close', () => { document.body.style.overflow = ''; });
    box.addEventListener('click', event => { if (event.target === box) box.close(); });
    box.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') show(index - 1);
        if (event.key === 'ArrowRight') show(index + 1);
    });
    box.addEventListener('touchstart', event => { startX = event.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', event => {
        const moved = startX === null ? 0 : event.changedTouches[0].clientX - startX;
        if (Math.abs(moved) > 50) show(index + (moved < 0 ? 1 : -1));
        startX = null;
    });
}

// ---------- Donation: open an account photo within the page ----------
const accountBox = document.getElementById('accountbox');
if (accountBox) {
    document.querySelectorAll('.account-photo').forEach(link => link.addEventListener('click', event => {
        event.preventDefault();
        const big = accountBox.querySelector('img');
        big.src = link.getAttribute('href');
        big.alt = link.querySelector('img').alt;
        accountBox.showModal();
    }));
    accountBox.addEventListener('click', event => { if (event.target.tagName !== 'IMG') accountBox.close(); });
}
