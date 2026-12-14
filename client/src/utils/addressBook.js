import { loadAddress, saveAddress } from "./checkout";

const KEY = "yoroma_address_book";

export const MAX_ADDRESSES = 5;

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function loadBook() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (stored && Array.isArray(stored.list)) return stored;
  } catch {
    return { list: [], defaultId: "" };
  }

  const old = loadAddress();
  if (!old) return { list: [], defaultId: "" };

  const first = { ...old, id: newId() };
  return { list: [first], defaultId: first.id };
}

export function saveBook(book) {
  try {
    localStorage.setItem(KEY, JSON.stringify(book));
  } catch {
    return;
  }

  const main = book.list.find((a) => a.id === book.defaultId);
  if (main) {
    const { id, ...address } = main;
    saveAddress(address);
  }
}