// Stand-in for MongoDB while the Express backend does not exist: everything lives in this browser.
import type { PublicUser, User } from "../types";
import { buildSeed, type Db } from "./seed";

const DB_KEY = "examdesk.db.v1";
const SESSION_KEY = "examdesk.session.v1";
let cache: Db | null = null;

export function db(): Db {
  if (cache) return cache;
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    try {
      cache = JSON.parse(raw) as Db;
      return cache;
    } catch {
      /* fall through to a fresh seed */
    }
  }
  cache = buildSeed(Date.now());
  persist();
  return cache;
}
export function persist() {
  if (cache) localStorage.setItem(DB_KEY, JSON.stringify(cache));
}
export function resetDb() {
  cache = buildSeed(Date.now());
  persist();
}
export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 10)}`;

export const toPublic = (u: User): PublicUser => {
  const { password: _omit, ...rest } = u;
  return rest;
};

// The session plays the part of the JWT the real backend will issue.
export function setSession(userId: string | null) {
  if (userId) localStorage.setItem(SESSION_KEY, JSON.stringify({ userId, token: newId("demo") }));
  else localStorage.removeItem(SESSION_KEY);
}
export function sessionUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { userId } = JSON.parse(raw) as { userId?: string };
    const u = db().users.find((x) => x.id === userId);
    return u && u.active ? u : null;
  } catch {
    return null;
  }
}
