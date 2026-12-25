import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(
  "create schema extensions;create extension pgcrypto with schema extensions",
);
const id = (i) => "00000000-0000-4000-8000-00000000000" + i;
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('app.actor')::uuid$$;
insert into auth.users values ('${id(1)}'),('${id(2)}');`);
await db.exec(readFileSync("supabase/migrations/001_wish.sql", "utf8"));
await db.exec(
  readFileSync("supabase/personal.sql", "utf8")
    .replace("UUID_CREADOR", id(1))
    .replace("UUID_DESTINATARIO", id(2)),
);
await db.exec(
  readFileSync("supabase/migrations/20261224170114_gift_pin.sql", "utf8"),
);
await db.exec(
  readFileSync(
    "supabase/migrations/20261224184220_reminders_guest_hour.sql",
    "utf8",
  ),
);
await db.exec(
  readFileSync(
    "supabase/migrations/20261224185446_categories_letters.sql",
    "utf8",
  ),
);
await db.exec(
  readFileSync(
    "supabase/migrations/20261224191801_remove_claim_ticket.sql",
    "utf8",
  ),
);
await db.exec(
  readFileSync("supabase/migrations/20261224221412_letter_opening.sql", "utf8"),
);
await db.exec(
  readFileSync("supabase/migrations/20261225021626_ticket_order.sql", "utf8"),
);
await db.exec(
  readFileSync("supabase/migrations/20261225022729_secret_ticket_color.sql", "utf8"),
);
await db.exec("set role authenticated");
assert.equal((await call(2, "read")).tickets.length, 6);
async function call(actor, op, p = {}) {
  await db.exec(`set app.actor='${id(actor)}'`);
  return (
    await db.query("select public.wish($1,$2) as b", [op, JSON.stringify(p)])
  ).rows[0].b;
}
const t = {
  id: id(4),
  title: "Sushi",
  body: "Secreto",
  category: "Comida",
  active: true,
  secret: true,
  limit: 1,
  unlock: "",
};
await assert.rejects(call(3, "read"), /asignada/);
await assert.rejects(call(2, "save", t), /permitida/);
await call(1, "save", { ...t, unlock: "2099-01-01" });
await assert.rejects(call(2, "redeem", t), /disponibilidad/);
await call(1, "save", t);
const current = (await call(1, "read")).tickets.map((t) => t.id);
assert.equal(current.at(-1), t.id);
const order = { previous: current, ids: [t.id, ...current.slice(0, -1)] };
await assert.rejects(call(2, "order_tickets", order), /permitida/);
for (const ids of [
  current.slice(1),
  [...current.slice(1), t.id],
  [...current.slice(1), "other"],
]) {
  await assert.rejects(
    call(1, "order_tickets", { previous: current, ids }),
    /inválido/,
  );
}
await call(1, "order_tickets", order);
await assert.rejects(call(1, "order_tickets", order), /cambió/);
await call(1, "save", t);
const visible = (await call(2, "read")).tickets;
assert.deepEqual(
  visible.map((t) => t.id),
  order.ids,
);
assert.equal(visible[0].body, "");
const food = (await call(1, "read")).categories.find(k => k.name === t.category);
assert.equal(visible[0].color, food.color);
await call(1, "save", { ...t, icon: "Café", color: "#123456" });
const masked = (await call(2, "read")).tickets[0];
assert.equal(masked.color, "#123456");
assert.equal(masked.icon, undefined);
assert.equal(masked.title, "Regalo secreto");
assert.equal(masked.category, "Especial");
assert.equal(masked.body, "");
const c = (await call(2, "redeem", { id: t.id })).claims[0];
assert.equal(c.title, "Sushi");
await assert.rejects(call(2, "redeem", { id: t.id }), /disponibilidad/);
await assert.rejects(
  call(2, "status", { id: c.id, status: "Confirmado" }),
  /permitida/,
);
for (const status of ["Confirmado", "Entregado"])
  await call(1, "status", { id: c.id, status });
assert.equal(
  (await call(2, "memory", { id: c.id, memory: "Gracias" })).claims[0].memory,
  "Gracias",
);

await assert.rejects(call(2, "remove_claim", { id: c.id }), /denegado/);
await assert.rejects(call(2, "delete_ticket", { id: t.id }), /denegado/);
await assert.rejects(call(1, "delete_ticket", { id: t.id }), /canjes/);
assert.equal((await call(1, "remove_claim", { id: c.id })).claims.length, 0);
const restored = (await call(2, "redeem", { id: t.id })).claims[0];
await assert.rejects(call(1, "delete_ticket", { id: t.id }), /canjes/);
await call(1, "remove_claim", { id: restored.id });
const removed = await call(1, "delete_ticket", { id: t.id });
assert.equal(removed.tickets.length, 6);
assert.ok(!removed.tickets.some((v) => v.id === t.id));
await call(1, "save", t);
console.log("PostgreSQL OK");

const pin = async (code) => db.query("select public.set_gift_pin($1)", [code]);
const open = async (code) =>
  (await db.query("select public.open_gift($1) as result", [code])).rows[0]
    .result;
const guest = async (token, op = "read", payload = {}) =>
  (
    await db.query("select public.guest_wish($1,$2,$3) as result", [
      token,
      op,
      JSON.stringify(payload),
    ])
  ).rows[0].result;
await call(2, "read");
await assert.rejects(pin("012345"), /denegado/);
await call(1, "read");
await assert.rejects(pin("123"), /seis/);
const settings = {
  phone: "56900000000",
  buttons: [{ label: "Recordar", text: "Hola {regalo}", ticket: "" }],
};
await assert.rejects(call(2, "reminders", settings), /denegado/);
await assert.rejects(
  call(1, "reminders", { ...settings, phone: "wrong" }),
  /número/,
);
assert.deepEqual((await call(1, "reminders", settings)).reminders, settings);
await pin("012345");
await db.exec("reset role; set role anon");
for (let i = 0; i < 5; i++)
  assert.equal((await open("222222")).error, i === 4 ? "blocked" : "invalid");
assert.equal((await open("012345")).error, "blocked");
await db.exec(
  "reset role; update wish_private.access set blocked_until=now()-interval '1 second';set role anon",
);
const { token } = await open("012345");
assert.ok(token);
assert.deepEqual((await guest(token)).reminders, settings);
await assert.rejects(guest(token, "reminders", settings), /denegado/);
assert.equal((await guest(token)).admin, false);
await assert.rejects(guest(token, "save", t), /denegado/);
const ticket = (await guest(token)).tickets[1];
assert.equal(
  (await guest(token, "redeem", { id: ticket.id })).claims[0].idTicket,
  ticket.id,
);
await db.exec("reset role;set role authenticated");
await pin("111222");
assert.equal((await guest(token)).error, "expired");
const next = await open("111222");
assert.ok(next.token);
await guest(next.token, "logout");
assert.equal((await guest(next.token)).error, "expired");
const timed = await open("111222");
await db.exec("reset role");
assert.ok(
  (
    await db.query(
      "select expires_at between now()+interval '59 minutes' and now()+interval '1 hour' as valid from wish_private.access",
    )
  ).rows[0].valid,
);
await db.exec(
  "update wish_private.access set expires_at=now()-interval '1 second'",
);
assert.equal((await guest(timed.token)).error, "expired");

await db.exec("set role authenticated");
const previous = (await call(1, "read")).categories;
const change = (categories) => call(1, "categories", { categories, previous });
await assert.rejects(
  change(previous.filter((k) => k.name !== "Comida")),
  /sin tickets/,
);
const moved = previous.map((k) =>
  k.name === "Comida" ? { ...k, name: "Antojos", active: false } : k,
);
const changed = await change(moved);
assert.ok(changed.tickets.some((t) => t.category === "Antojos"));
assert.ok(
  !(await call(2, "read")).tickets.some((t) => t.category === "Antojos"),
);
const letter = {
  id: id(8),
  title: "Hola",
  body: "Mi vida",
  icon: "💕",
  photo: "data:image/jpeg;base64,/9j/AA==",
};
await assert.rejects(call(2, "send_letter", letter), /permitida/);
assert.equal((await call(1, "send_letter", letter)).letters[0].hasPhoto, true);
await call(2, "read");
const access = await open("111222");
await db.exec(
  "reset role; set role anon;set app.actor='00000000-0000-4000-8000-000000000003'",
);
assert.equal((await guest(access.token)).letters[0].title, "Hola");
await assert.rejects(guest(access.token, "send_letter", letter), /denegado/);
const photo = (token) =>
  db.query("select public.letter_photo($1,$2) as photo", [letter.id, token]);
assert.equal((await photo(access.token)).rows[0].photo, letter.photo);
await assert.rejects(photo("invalid"), /denegado/);

assert.deepEqual(await guest(access.token, "letter_status"), {
  total: 1,
  unread: 1,
});
assert.equal((await guest("invalid", "open_letter", letter)).error, "expired");
assert.equal((await guest(access.token)).letters[0].openedAt, null);
const stamp = (await guest(access.token, "open_letter", { id: letter.id }))
  .letters[0].openedAt;
assert.ok(Date.parse(stamp));
assert.equal(
  (await guest(access.token, "open_letter", { id: letter.id })).letters[0]
    .openedAt,
  stamp,
);
assert.deepEqual(await guest(access.token, "letter_status"), {
  total: 1,
  unread: 0,
});
await db.exec("reset role;set role authenticated");
await assert.rejects(call(1, "open_letter", letter), /permitida/);
assert.equal((await call(1, "read")).letters[0].openedAt, stamp);
console.log("Categories, letters and first opening OK");
await db.close();
console.log("PIN OK");
