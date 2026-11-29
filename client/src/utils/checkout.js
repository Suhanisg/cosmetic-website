const CHECKOUT_KEY = "yoroma_checkout";
const ADDRESS_KEY = "yoroma_address";
const ORDERS_KEY = "yoroma_orders";
const LAST_ORDER_KEY = "yoroma_last_order";

export function saveCheckout(item) {
  try {
    sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(item));
  } catch (e) {
    console.error(e);
  }
}

export function loadCheckout() {
  try {
    return JSON.parse(sessionStorage.getItem(CHECKOUT_KEY));
  } catch (e) {
    return null;
  }
}

export function saveAddress(address) {
  try {
    localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
  } catch (e) {
    console.error(e);
  }
}

export function loadAddress() {
  try {
    return JSON.parse(localStorage.getItem(ADDRESS_KEY));
  } catch (e) {
    return null;
  }
}

export function saveOrder(order) {
  try {
    sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
    const old = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
    old.push(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(old));
  } catch (e) {
    console.error(e);
  }
}

export function loadLastOrder() {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY));
  } catch (e) {
    return null;
  }
}