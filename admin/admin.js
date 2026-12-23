let next = Date.now();
let dirty = false;

document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.classList.contains('add')) {
        const box = button.closest('fieldset');
        const html = box.querySelector('template').innerHTML.replaceAll('__i__', next++);
        box.querySelector('.items').insertAdjacentHTML('beforeend', html);
        box.querySelector('.items').lastElementChild.querySelector('input,textarea').focus();
        dirty = true;
        return;
    }
    const item = button.closest('.item');
    const move = button.dataset.move;
    if (!item || !move) return;
    if (move === 'up' && item.previousElementSibling) item.previousElementSibling.before(item);
    else if (move === 'down' && item.nextElementSibling) item.nextElementSibling.after(item);
    else if (move === 'remove' && confirm('Delete this item? It is removed when you press Save.')) item.remove();
    else return;
    dirty = true;
});

// PHP reads rows in the order they are sent, so moved rows keep their new order.
document.addEventListener('input', event => {
    if (event.target.closest('#edit')) dirty = true;
});
document.addEventListener('submit', event => {
    const message = event.target.dataset.confirm;
    if (message && !confirm(message)) return event.preventDefault();
    dirty = false;
});
window.addEventListener('beforeunload', event => {
    if (dirty) event.preventDefault();
});
