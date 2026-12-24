import { expect, test } from "vitest";
import { dependableStorage } from "./storage";

const working = () => {
  const kept = new Map<string, string>();
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value); }, removeItem: (key: string) => { kept.delete(key); } };
};

test("what the browser keeps is there for the next page", () => {
  const browser = working();
  dependableStorage(() => browser).write("visitor", "ada");
  expect(dependableStorage(() => browser).read("visitor")).toBe("ada");
});

test("where storage is blocked, the page still remembers", () => {
  const storage = dependableStorage(() => { throw new DOMException("denied", "SecurityError"); });
  expect(storage.read("visitor")).toBeNull();
  storage.write("visitor", "ada");
  expect(storage.read("visitor")).toBe("ada");
  storage.remove("visitor");
  expect(storage.read("visitor")).toBeNull();
});

test("a full storage never brings back an older value", () => {
  const browser = working();
  browser.setItem("draft", "old");
  let full = true;
  const storage = dependableStorage(() => ({ ...browser, setItem: (key, value) => { if (full) throw new DOMException("full", "QuotaExceededError"); browser.setItem(key, value); } }));
  storage.write("draft", "new");
  expect(storage.read("draft")).toBe("new");
  full = false;
  storage.write("draft", "newest");
  expect([storage.read("draft"), browser.getItem("draft")]).toEqual(["newest", "newest"]);
});
