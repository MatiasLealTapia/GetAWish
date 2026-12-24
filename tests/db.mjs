import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const id = (i) => "00000000-0000-4000-8000-00000000000" + i;
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('app.actor')::uuid$$;
insert into auth.users values ('${id(1)}'),('${id(2)}');`);
await db.exec(readFileSync("supabase/migrations/001_wish.sql", "utf8"));
await db.exec(
  readFileSync("supabase/personal.sql","utf8").replace("UUID_CREADOR",id(1)).replace("UUID_DESTINATARIO",id(2))
);
await db.exec("set role authenticated");
assert.equal((await call(2,"read")).tickets.length,6);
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
assert.equal((await call(2, "read")).tickets[0].body, "");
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
await db.close();
console.log("PostgreSQL OK");
