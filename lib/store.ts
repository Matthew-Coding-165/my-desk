import fs from "node:fs";
import path from "node:path";
import type { Store } from "./types";

const DATA_DIR = process.env.DESK_DATA_DIR || path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

function emptyStore(): Store {
  return { settings: {} };
}

export function readStore(): Store {
  try {
    if (!fs.existsSync(STORE_PATH)) return emptyStore();
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<Store>;
    return { settings: parsed.settings ?? {} };
  } catch (error) {
    console.error("[my-desk] Could not read data store; starting fresh.", error);
    return emptyStore();
  }
}

export function writeStore(store: Store): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${STORE_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmp, STORE_PATH);
}

/** Read, mutate, and persist synchronously. If the mutator throws, nothing is written. */
export function updateStore<T>(mutator: (store: Store) => T): T {
  const store = readStore();
  const result = mutator(store);
  writeStore(store);
  return result;
}
