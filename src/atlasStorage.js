// Keep previews on the same origin without exposing production keys to their storage API.
// Bulk operations see only logical keys in the current namespace.
export function createAtlasStorage(storage, prefix) {
  if (!prefix || !storage) return storage;

  function keys() {
    return Array.from({ length: storage.length }, (_, index) => storage.key(index))
      .filter((key) => key?.startsWith(prefix))
      .map((key) => key.slice(prefix.length));
  }

  return {
    get length() {
      return keys().length;
    },
    key: (index) => keys()[index] ?? null,
    getItem: (key) => storage.getItem(prefix + key),
    setItem: (key, value) => storage.setItem(prefix + key, value),
    removeItem: (key) => storage.removeItem(prefix + key),
  };
}

const base = import.meta.env?.BASE_URL ?? '/';
export const isAtlasPreview = base !== '/' && base !== '/PokeAtlas/';
const prefix = isAtlasPreview ? 'atlas-preview:' + base + ':' : '';

export function getAtlasStorage() {
  return createAtlasStorage(globalThis.localStorage, prefix);
}
