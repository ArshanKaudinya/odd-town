/** Hands out copies of whatever a picture needs and takes them all back before the next one. */
export const createStore = <Key, Model>(build: (key: Key) => Model) => {
  const shelves = new Map<Key, Model[]>();
  let lent = new Map<Key, number>();
  return {
    borrow: (key: Key): Model => {
      const copy = lent.get(key) ?? 0;
      lent.set(key, copy + 1);
      const shelf = shelves.get(key) ?? [];
      shelves.set(key, shelf);
      return (shelf[copy] ??= build(key));
    },
    returnAll: () => { lent = new Map(); },
  };
};
