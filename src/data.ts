import { guestToken } from "./guest";
import type { Reminders } from "./WhatsApp";
import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } =
  import.meta.env;
export const db =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true },
      })
    : null;
export const demo =
  !db &&
  !url &&
  !key &&
  (import.meta.env.DEV ||
    ["localhost", "127.0.0.1"].includes(location.hostname));
export type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  active: boolean;
};
export type Letter = {
  openedAt?: string | null;
  id: string;
  title: string;
  body: string;
  icon: string;
  created: string;
  hasPhoto: boolean;
  photo?: string;
};
export type Ticket = {
  icon?: string;
  color?: string;
  id: string;
  title: string;
  body: string;
  category: string;
  limit: number;
  unlock: string;
  secret: boolean;
  active: boolean;
};
export type Claim = {
  body: string;
  idTicket: string;
  id: string;
  title: string;
  date: string;
  note: string;
  status: string;
  created: string;
  memory: string;
};
export type Book = {
  categories: Category[];
  letters: Letter[];
  reminders?: Reminders;
  admin: boolean;
  name: string;
  letter: string;
  tickets: Ticket[];
  claims: Claim[];
};
export const initial: Book = {
  categories: ["Cine", "Comida", "Paseos", "Especial"].map((name, i) => ({
    name,
    id: name,
    active: true,
    icon: i === 3 ? "Estrella" : name,
    color: ["#FFDFDA", "#F8E7BA", "#D6E9E1", "#E8DFF6"][i],
  })),
  letters: [],
  admin: true,
  name: "Para ti",
  letter:
    "Quería regalarte algo que pudiéramos vivir juntos. Elige un plan cuando quieras y yo me encargo del resto.",
  claims: [],
  tickets: [
    [
      "Noche de cine",
      "Elige la película. Yo preparo las palomitas y traigo tu dulce favorito.",
      "Cine",
    ],
    [
      "Cena para dos",
      "Una mesa para dos en tu restaurante favorito. Esta vez invito yo.",
      "Comida",
    ],
    [
      "Escapada al mar",
      "Un día de paseo, fotos y atardecer junto al mar.",
      "Paseos",
    ],
    ["Café y algo dulce", "Una tarde sin apuro con café y pastel.", "Comida"],
    ["Pícnic al atardecer", "Manta, fruta y una tarde en el parque.", "Paseos"],
    [
      "Un deseo libre",
      "Pide un plan que te haga ilusión y lo organizamos juntos.",
      "Especial",
    ],
  ].map(([title, body, category], i) => ({
    id: String(i + 1),
    title,
    body,
    category,
    secret: i === 4,
    active: true,
    unlock: "",
    limit: i === 3 ? 0 : i === 0 ? 2 : 1,
  })),
};
export function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago",
  }).format(new Date());
}
export function remaining(b: Book, t: Ticket) {
  return t.limit
    ? t.limit - b.claims.filter((c) => c.idTicket === t.id).length
    : Infinity;
}
export function local(action: string, p: any): Book {
  const b: Book = JSON.parse(
    localStorage.getItem("wish-v1") || JSON.stringify(initial),
  );
  b.categories ??= initial.categories;
  b.letters ??= [];
  const result = simulate(b, action, p);
  localStorage.setItem("wish-v1", JSON.stringify(result));
  return result;
}
export function simulate(source: Book, action: string, p: any): Book {
  const b = structuredClone(source);
  if (action === "open_letter" && !b.admin) {
    const letter = b.letters.find((l) => l.id === p.id);
    if (letter && !letter.openedAt) letter.openedAt = new Date().toISOString();
  }
  if (action === "categories") {
    for (const t of b.tickets) {
      const old = b.categories.find((c) => c.name === t.category);
      const next = p.categories.find((c: Category) => c.id === old?.id);
      if (!next) throw Error("Solo puedes eliminar categorías sin tickets");
      t.category = next.name;
    }
    b.categories = p.categories;
  }
  if (action === "send_letter") b.letters.unshift(p);
  if (action === "reminders") b.reminders = p;
  if (action === "profile") {
    b.name = p.name;
    b.letter = p.letter;
  }
  if (action === "remove_claim" || action === "delete_ticket") {
    if (!b.admin) throw Error("Acceso denegado");
    if (action === "remove_claim") {
      b.claims = b.claims.filter((c) => c.id !== p.id);
    } else {
      if (b.claims.some((c) => c.idTicket === p.id))
        throw Error("Primero quita todos los canjes de este ticket.");
      b.tickets = b.tickets.filter((t) => t.id !== p.id);
      if (b.reminders)
        b.reminders.buttons = b.reminders.buttons.filter(
          (v) => v.ticket !== p.id,
        );
    }
  }
  if (action === "save") {
    const index = b.tickets.findIndex((t) => t.id === p.id);
    if (index < 0) b.tickets.push(p);
    else b.tickets[index] = p;
  }
  if (action === "order_tickets") {
    if (!b.admin) throw Error("Acceso denegado");
    const map = new Map(b.tickets.map((t) => [t.id, t]));
    if (
      JSON.stringify([...map.keys()]) !== JSON.stringify(p.previous) ||
      p.ids.length !== map.size ||
      new Set(p.ids).size !== map.size ||
      p.ids.some((id: string) => !map.has(id))
    )
      throw Error("Actualiza y vuelve a ordenar.");
    b.tickets = p.ids.map((id: string) => map.get(id)!);
  }
  if (action === "redeem") {
    const t = b.tickets.find((t) => t.id === p.id);
    if (
      !t?.active ||
      remaining(b, t) <= 0 ||
      t.unlock > today() ||
      (p.date && p.date < today())
    )
      throw Error("Revisa la fecha y la disponibilidad.");
    b.claims.unshift({
      ...p,
      id: crypto.randomUUID(),
      idTicket: t.id,
      body: t.body,
      title: t.title,
      created: today(),
      status: "Pendiente",
      memory: "",
    });
  }
  const c = b.claims.find((c) => c.id === p.id);
  if (c && action === "status") c.status = p.status;
  if (c && action === "memory") c.memory = p.memory;

  return b;
}
export async function request(action = "read", p: any = {}): Promise<Book> {
  if (demo) return local(action, p);
  if (!db) throw Error("Falta configurar Supabase.");
  const token = location.pathname === "/admin" ? null : guestToken();
  const payload = { op: action, payload: p };
  const { error, data } = token
    ? await db.rpc("guest_wish", { token, ...payload })
    : await db.rpc("wish", payload);
  if (data?.error === "expired") {
    location.reload();
    throw Error("Sesión vencida");
  }
  if (error) throw Error(error.message);
  return data;
}
