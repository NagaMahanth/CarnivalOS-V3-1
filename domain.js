export const initialMenu = [
  { id: 'burger', name: 'Veg Burger', category: 'Mains', price: 80, stock: 40 },
  { id: 'fries', name: 'French Fries', category: 'Sides', price: 50, stock: 50 },
  { id: 'sandwich', name: 'Grilled Sandwich', category: 'Mains', price: 70, stock: 35 },
  { id: 'lime', name: 'Lime Cooler', category: 'Drinks', price: 40, stock: 60 },
  { id: 'brownie', name: 'Chocolate Brownie', category: 'Desserts', price: 60, stock: 25 }
];

export function freshState() {
  return { menu: structuredClone(initialMenu), orders: [], settings: { stallName: 'Carnival Kitchen' } };
}

export function cartTotal(cart) {
  return cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

export function changeQuantity(cart, item, delta) {
  if (!Number.isInteger(delta)) throw new Error('Invalid quantity.');
  const existing = cart.find(line => line.id === item.id);
  const quantity = (existing?.quantity ?? 0) + delta;
  if (quantity > item.stock) throw new Error('Not enough portions available.');
  const rest = cart.filter(line => line.id !== item.id);
  return quantity > 0 ? [...rest, { id: item.id, name: item.name, price: item.price, quantity }] : rest;
}

export function createOrder(state, draft, id, now) {
  if (!draft.cart.length) throw new Error('Add at least one item.');
  if (!draft.name.trim()) throw new Error('Enter a customer name.');
  if (!/^\d{10}$/.test(draft.phone.trim())) throw new Error('Enter a 10-digit phone number.');
  for (const line of draft.cart) {
    const item = state.menu.find(m => m.id === line.id);
    if (!item || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > item.stock)
      throw new Error('Menu availability has changed. Review the order.');
  }
  const items = draft.cart.map(line => {
    const item = state.menu.find(m => m.id === line.id);
    return { id: item.id, name: item.name, price: item.price, quantity: line.quantity };
  });
  const order = {
    id, number: Math.max(0, ...state.orders.map(o => o.number)) + 1,
    name: draft.name.trim(), phone: draft.phone.trim(), items,
    total: cartTotal(items), status: 'Pending', payment: null, createdAt: now
  };
  return {
    ...state,
    menu: state.menu.map(item => ({ ...item, stock: item.stock - (items.find(l => l.id === item.id)?.quantity ?? 0) })),
    orders: [order, ...state.orders]
  };
}

export function transitionOrder(state, id, status) {
  const order = state.orders.find(o => o.id === id);
  const allowed = { Pending: ['Accepted', 'Declined'], Accepted: ['Ready'], Ready: ['Completed'] };
  if (!order || !allowed[order.status]?.includes(status)) throw new Error('This action is unavailable.');
  return {
    ...state,
    orders: state.orders.map(o => o.id === id ? { ...o, status } : o),
    menu: status === 'Declined' ? state.menu.map(item => ({
      ...item, stock: item.stock + (order.items.find(l => l.id === item.id)?.quantity ?? 0)
    })) : state.menu
  };
}

export function confirmPayment(state, id, method, now) {
  const order = state.orders.find(o => o.id === id);
  if (!['Cash', 'UPI'].includes(method)) throw new Error('Choose Cash or UPI.');
  if (!order || !['Accepted', 'Ready', 'Completed'].includes(order.status) || order.payment) throw new Error('Payment cannot be confirmed.');
  return { ...state, orders: state.orders.map(o => o.id === id ? { ...o, payment: { method, amount: o.total, confirmedAt: now } } : o) };
}
