import { cartTotal, changeQuantity } from './domain.js';
import { configured, fetchState, applyAction, subscribe } from './backend.js';

const root = document.querySelector('#app');
let state = { menu:[], orders:[], settings:{ stallName:'Carnival Kitchen' } };
let busy = false;
let page = 'Overview', filter = 'All', category = 'All';
let draft = { name: '', phone: '', cart: [] };
let notice = '';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const money = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const pages = ['Overview', 'New order', 'Orders', 'Payments', 'Inventory', 'Reports', 'Settings'];
const symbols = ['◈', '＋', '▤', '₹', '▦', '▥', '⚙'];
const time = value => new Date(value).toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' });
const button = (label, action, id = '', extra = '') => `<button type="button" data-action="${action}" data-id="${escape(id)}" ${extra}>${label}</button>`;
const empty = message => `<div class="empty">${message}</div>`;
async function commit(action, payload) {
  if (busy) throw new Error('Please wait for the current update.');
  busy = true;
  try { state = await applyAction(action, payload); }
  finally { busy = false; }
}
function render() {
  root.innerHTML = `<div class="layout">
    <aside class="sidebar"><div class="brand"><span class="mark">C</span><div>CarnivalOS <small>WORKSPACE · V3</small></div></div>
      <nav>${pages.map((p,i) => button(`<span class="nav-icon">${symbols[i]}</span>${p}`, 'page', p, `class="${page === p ? 'active' : ''}"`)).join('')}</nav>
      <div class="side-foot">CarnivalOS V3</div>
    </aside>
    <div class="main"><header><div class="mobile-brand"><span class="mark">C</span> CarnivalOS</div>
      <div class="breadcrumb">Workspace / <b>${page}</b></div>
      <div class="header-actions"><span class="demo">Shared workspace</span>${button('⚙ <span>Settings</span>', 'page', 'Settings', 'class="settings-button" aria-label="Settings"')}</div>
    </header>
    <nav class="mobile-nav">${pages.filter(p => p !== 'Settings').map(p => button(p, 'page', p, `class="${page === p ? 'active' : ''}"`)).join('')}</nav>
    <main><div class="page-heading"><div><div class="eyebrow">${escape(state.settings.stallName)}</div><h1>${page}</h1></div>
      ${page === 'Overview' ? button('＋ New order', 'page', 'New order', 'class="primary"') : ''}</div>
    ${notice ? `<div role="status" class="notice">${escape(notice)} ${button('Dismiss', 'dismiss')}</div>` : ''}
    ${content()}</main></div></div>`;
}
function content() {
  if (page === 'Overview') {
    const paid = state.orders.filter(o => o.payment);
    return `<p class="intro">Your counter at a glance.</p><div class="stats">
      ${[['Orders',state.orders.length],['Awaiting acceptance',state.orders.filter(o => o.status === 'Pending').length],
      ['Collected',money(paid.reduce((n,o) => n + o.payment.amount, 0))],['Ready',state.orders.filter(o => o.status === 'Ready').length]]
      .map(([label,value]) => `<article class="stat"><small>${label}</small><strong>${value}</strong></article>`).join('')}</div>
      <h2>Recent orders</h2>${cards(state.orders.slice(0,4))}`;
  }
  if (page === 'New order') return orderEntry();
  if (page === 'Orders') {
    const filters = ['All','Pending','Accepted','Ready','Completed','Declined'];
    return `<p class="intro">Accept incoming orders and manage preparation.</p>
      <div class="tabs">${filters.map(f => button(f, 'filter', f, `class="${filter === f ? 'selected' : ''}"`)).join('')}</div>
      ${cards(state.orders.filter(o => filter === 'All' || o.status === filter))}`;
  }
  if (page === 'Payments') {
    const orders = state.orders.filter(o => ['Accepted','Ready','Completed'].includes(o.status));
    return `<p class="intro">Confirm received payments by Cash or UPI.</p><div class="cards">${orders.map(o =>
      `<article class="order-card"><div class="card-top"><b>Order #${o.number}</b><span class="badge">${o.payment ? 'Paid' : 'Unpaid'}</span></div>
      <h3>${escape(o.name)}</h3><p>${money(o.total)}</p>
      ${o.payment ? `<p>Confirmed · ${escape(o.payment.method)}</p>` :
      `<div class="actions">${button('Confirm Cash','pay',o.id,'data-method="Cash" class="primary"')}${button('Confirm UPI','pay',o.id,'data-method="UPI"')}</div>`}
      </article>`).join('') || empty('No accepted orders awaiting payment.')}</div>`;
  }
  if (page === 'Inventory') return `<p class="intro">Available portions for each menu item.</p><div class="inventory">
    ${state.menu.map(m => `<article class="panel"><h3>${escape(m.name)}</h3><p>${escape(m.category)} · ${money(m.price)}</p>
      <form data-form="stock" data-id="${escape(m.id)}"><label>Available portions<input type="number" min="0" step="1" name="stock" required value="${m.stock}"></label><button>Save stock</button></form></article>`).join('')}</div>`;
  if (page === 'Reports') {
    const paid = state.orders.filter(o => o.payment);
    return `<p class="intro">Summary of confirmed payments.</p><div class="stats">${['Cash','UPI'].map(method =>
      `<article class="stat"><small>${method}</small><strong>${money(paid.filter(o => o.payment.method === method).reduce((n,o) => n + o.payment.amount,0))}</strong></article>`).join('')}</div>
      <h2>Order record</h2>${cards(state.orders)}`;
  }
  return `<p class="intro">Workspace preferences for this local demonstration.</p><article class="panel narrow">
    <form data-form="settings"><label>Stall name<input name="stallName" required maxlength="60" value="${escape(state.settings.stallName)}"></label><button class="primary">Save settings</button></form></article>
    <h2>Add menu item</h2><article class="panel narrow"><form data-form="menu">
      <label>Item name<input name="name" required maxlength="60"></label>
      <label>Category<input name="category" required maxlength="40"></label>
      <label>Price in rupees<input name="price" type="number" min="1" step="1" required></label>
      <label>Available portions<input name="stock" type="number" min="0" step="1" required></label>
      <button class="primary">Add item</button></form></article>`;
}
function cards(orders) {
  return `<div class="cards">${orders.map(o => `<article class="order-card">
    <div class="card-top"><b>Order #${o.number}</b><span class="badge">${escape(o.status)}</span></div>
    <h3>${escape(o.name)}</h3><small>${escape(o.phone)} · ${time(o.createdAt)}</small>
    <ul>${o.items.map(i => `<li><span>${i.quantity} × ${escape(i.name)}</span><b>${money(i.price * i.quantity)}</b></li>`).join('')}</ul>
    <div class="total"><span>Total</span><strong>${money(o.total)}</strong></div>
    <p class="payment-note">${o.payment ? 'Paid · ' + escape(o.payment.method) : 'Unpaid'}</p>
    <div class="actions">${o.status === 'Pending' ? button('Accept','accept',o.id,'class="primary"') + button('Decline','decline',o.id,'class="danger"') : ''}
    ${o.status === 'Accepted' ? button('Mark ready','ready',o.id,'class="primary"') : ''}
    ${o.status === 'Ready' ? button('Complete','complete',o.id,'class="primary"') : ''}</div>
    </article>`).join('') || empty('No orders to display yet.')}</div>`;
}
function orderEntry() {
  const categories = ['All', ...new Set(state.menu.map(m => m.category))];
  return `<div class="entry"><section><div class="tabs">${categories.map(c => button(c,'category',c,`class="${category === c ? 'selected' : ''}"`)).join('')}</div>
    <div class="menu-grid">${state.menu.filter(m => category === 'All' || m.category === category).map(m =>
      `<article class="menu-card"><div class="menu-art">${escape(m.name.slice(0,1))}</div><h3>${escape(m.name)}</h3><p>${money(m.price)} · ${m.stock} available</p>
      ${button('＋ Add','add',m.id,m.stock < 1 ? 'disabled' : '')}</article>`).join('')}</div></section>
    <section class="panel cart"><h2>Current order</h2>
      <label>Customer name<input data-draft="name" value="${escape(draft.name)}" maxlength="100" autocomplete="name"></label>
      <label>Phone number<input data-draft="phone" value="${escape(draft.phone)}" inputmode="numeric" maxlength="10" autocomplete="tel"></label>
      <div class="cart-lines">${draft.cart.map(i => `<div class="cart-line"><b>${escape(i.name)}</b>
        <div class="quantity">${button('−','minus',i.id)}<span>${i.quantity}</span>${button('+','add',i.id)}</div></div>`).join('') || '<p class="muted">Add menu items to begin.</p>'}</div>
      <div class="total"><span>Total</span><strong>${money(cartTotal(draft.cart))}</strong></div>
      ${button('Place order','place','','class="primary full"')}</section></div>`;
}
root.addEventListener('input', e => {
  if (e.target.dataset.draft) draft[e.target.dataset.draft] = e.target.value;
});
root.addEventListener('click', async e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const { action, id, method } = el.dataset;
  notice = '';
  try {
    if (action === 'page') { page = id; if (id === 'Orders') filter = 'All'; }
    else if (action === 'filter') filter = id;
    else if (action === 'category') category = id;
    else if (action === 'add' || action === 'minus') {
      const item = state.menu.find(m => m.id === id);
      if (item) draft.cart = changeQuantity(draft.cart, item, action === 'add' ? 1 : -1);
    } else if (action === 'place') {
      await commit('create', { id:crypto.randomUUID(), name:draft.name, phone:draft.phone,
        cart:draft.cart.map(({ id, quantity }) => ({ id, quantity })) });
      draft = { name:'', phone:'', cart:[] }; page = 'Orders'; filter = 'All'; notice = 'Order placed.';
    } else if (['accept','decline','ready','complete'].includes(action)) {
      const status = { accept:'Accepted', decline:'Declined', ready:'Ready', complete:'Completed' }[action];
      await commit('transition', { id, status });
    } else if (action === 'pay') {
      if (!confirm(`Confirm ${method} payment received?`)) return;
      await commit('payment', { id, method });
      notice = 'Payment confirmed.';
    }
  } catch (error) { notice = error.message; }
  render();
});
root.addEventListener('submit', async e => {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  const data = new FormData(form);
  try {
  if (form.dataset.form === 'stock') {
    const stock = Number(data.get('stock'));
    if (!Number.isInteger(stock) || stock < 0) return;
    await commit('stock', { id:form.dataset.id, stock });
  } else if (form.dataset.form === 'menu') {
    const name = String(data.get('name')).trim(), category = String(data.get('category')).trim();
    const price = Number(data.get('price')), stock = Number(data.get('stock'));
    if (!name || !category || !Number.isSafeInteger(price) || price < 1 || !Number.isSafeInteger(stock) || stock < 0) return;
    await commit('menu', { id:crypto.randomUUID(), name, category, price, stock });
  } else if (form.dataset.form === 'settings') {
    const stallName = String(data.get('stallName')).trim();
    if (!stallName) return;
    await commit('settings', { stallName });
  }
  notice = 'Changes saved.';
  } catch (error) { notice = error.message || 'Update failed.'; }
  render();
});
async function start() {
  if (!configured) {
    root.textContent = 'Add the project URL and publishable key in config.js to connect.';
    return;
  }
  try {
    state = await fetchState();
    render();
    subscribe(async () => {
      try {
        const latest = await fetchState();
        if (!busy) { state = latest; render(); }
      } catch (error) { notice = error.message || 'Refresh failed.'; render(); }
    }, status => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        notice = 'Live updates disconnected. Refresh to reconnect.'; render();
      }
    });
  } catch (error) { root.textContent = error.message || 'Could not load workspace.'; }
}
start();
