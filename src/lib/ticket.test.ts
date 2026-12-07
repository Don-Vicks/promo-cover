import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeTicket, encodeTicket, ticketState, type Ticket } from "./ticket.ts";

const T: Ticket = { v: 1, p: "abc123", c: "0a1b2c3d4e5f", s: "Mama Tee’s", o: "Arsenal FC win", h: "Tottenham", a: "Arsenal", k: 1796574600, n: 37, of: 100, g: 5000 };
const g = (state: "pre" | "in" | "post", hs: number | null, as: number | null, detail = "FT") => ({
  state,
  detail,
  home: { name: "Spurs", fullName: "Tottenham Hotspur", score: hs },
  away: { name: "Arsenal", fullName: "Arsenal", score: as },
});

test("ticket round-trips through its link", () => {
  assert.deepEqual(decodeTicket(encodeTicket(T)), T);
});

test("tampered or junk tickets are refused", () => {
  assert.equal(decodeTicket("not-a-ticket"), null);
  assert.equal(decodeTicket(encodeTicket({ ...T, c: "ZZZ" })), null);
  assert.equal(decodeTicket(encodeTicket({ ...T, g: -1 })), null);
  assert.equal(decodeTicket(null), null);
});

test("ticket state follows the match", () => {
  assert.equal(ticketState(T.o, null), "before");
  assert.equal(ticketState(T.o, g("pre", null, null, "Scheduled")), "before");
  assert.equal(ticketState(T.o, g("in", 0, 1, "Second Half")), "live");
  assert.equal(ticketState(T.o, g("post", 1, 2)), "won");
  assert.equal(ticketState(T.o, g("post", 2, 2)), "lost");
  assert.equal(ticketState("Draw", g("post", 2, 2)), "won");
  assert.equal(ticketState(T.o, g("post", 0, 0, "Postponed")), "void");
});

test("voucher tickets round-trip; bad voucher fields are refused", () => {
  const v: Ticket = { ...T, y: "v", d: 30 };
  assert.deepEqual(decodeTicket(encodeTicket(v)), v);
  assert.deepEqual(decodeTicket(encodeTicket({ ...T, y: "c" })), { ...T, y: "c" });
  assert.equal(decodeTicket(encodeTicket({ ...T, y: "v" })), null);
  assert.equal(decodeTicket(encodeTicket({ ...T, y: "v", d: 0 })), null);
  assert.equal(decodeTicket(encodeTicket({ ...T, y: "v", d: 9999 })), null);
  assert.equal(decodeTicket(encodeTicket({ ...T, y: "x" as "c" })), null);
  assert.equal(decodeTicket(encodeTicket({ ...T, d: 30 })), null);
});

test("demo tickets carry a simulated result; junk is refused", () => {
  assert.deepEqual(decodeTicket(encodeTicket({ ...T, dm: "w" })), { ...T, dm: "w" });
  assert.equal(decodeTicket(encodeTicket({ ...T, dm: "x" as "w" })), null);
});

test("after extra time or penalties a ticket waits for the 90-minute result", () => {
  assert.equal(ticketState(T.o, g("post", 2, 1, "AET")), "pending");
  assert.equal(ticketState(T.o, g("post", 1, 1, "FT-Pens")), "pending");
  assert.equal(ticketState(T.o, g("post", 1, 1, "Final - Penalties")), "pending");
  assert.notEqual(ticketState(T.o, g("post", 1, 0, "Suspended")), "pending");
});
