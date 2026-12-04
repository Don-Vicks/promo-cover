"use client";

// Promos live in this browser for the hackathon (PRD decision D3). The cover
// and the receipt are on-chain, so losing this only loses the order log.

import type { PromoRecord } from "./promo";

const KEY = "promo-cover:promos:v1";

function readAll(): Record<string, PromoRecord> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, PromoRecord>;
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, PromoRecord>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage blocked or full: the page keeps working for this visit.
  }
}

export function loadPromo(id: string): PromoRecord | null {
  return readAll()[id] ?? null;
}

export function listPromos(): PromoRecord[] {
  return Object.values(readAll()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function savePromo(p: PromoRecord) {
  const all = readAll();
  all[p.id] = p;
  writeAll(all);
}

export function newId(): string {
  const b = new Uint8Array(6);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
