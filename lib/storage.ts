/** Browser storage that keeps things in memory instead, for as long as the page is open, where the browser refuses to store them. */
export const dependableStorage = (open: () => Pick<Storage, "getItem" | "setItem" | "removeItem">) => {
  const refused = new Map<string, string>();
  return {
    read: (key: string) => {
      if (refused.has(key)) return refused.get(key)!;
      try { return open().getItem(key); } catch { return null; }
    },
    write: (key: string, value: string) => {
      try {
        open().setItem(key, value);
        refused.delete(key);
      } catch { refused.set(key, value); }
    },
    remove: (key: string) => {
      refused.delete(key);
      try { open().removeItem(key); } catch { /* A browser that can't be asked has kept nothing. */ }
    },
  };
};

/** Shared by every tab, until the visitor clears it. */
export const browserStorage = dependableStorage(() => localStorage);
/** Lives as long as this tab, through reloads and through signing in. */
export const tabStorage = dependableStorage(() => sessionStorage);
