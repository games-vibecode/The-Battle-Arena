function pack() {
  return JSON.stringify(G, (k, v) =>
    k === 'occ'
      ? undefined
      : v instanceof Set
        ? { __set: [...v] }
        : v instanceof Uint8Array
          ? { __u8: Array.from(v).join('') }
          : v
  );
}
function unpack(s) {
  return JSON.parse(s, (k, v) =>
    v && typeof v === 'object' && v.__set
      ? new Set(v.__set)
      : v && typeof v === 'object' && typeof v.__u8 === 'string'
        ? Uint8Array.from(v.__u8, ch => +ch)
        : v
  );
}
function pub() {
  if (!NET || !G) return Promise.resolve();
  G.seq++;
  lastStateAt = Date.now();
  return NET.send({ t: 'state', state: pack() });
}
const LS = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
      return true;
    } catch (e) {
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  }
};
function saveLocal() {
  if (NET || !G) return;
  if (G.over) {
    LS.del('coroas-save');
    return;
  }
  LS.set('coroas-save', JSON.stringify({ v: 3, humans: localHumans, state: pack() }));
}
