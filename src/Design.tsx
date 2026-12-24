import { useState, type CSSProperties } from "react";
import {
  Heart,
  Popcorn,
  Utensils,
  Sunset,
  Star,
  Gift,
  Camera,
  Flower2,
  Music,
  Gamepad2,
  Coffee,
  Plane,
  Sparkles,
  Mail,
  IceCreamCone,
  Pizza,
  BookHeart,
  Crown,
  Moon,
  Sun,
  Cat,
  PawPrint,
  Ticket as Pass,
  Car,
  MapPin,
  ArrowUp,
  ArrowDown,
  Plus,
  type LucideIcon,
} from "lucide-react";
import type { Book, Ticket, Category } from "./data";
const symbols: Record<string, LucideIcon> = {
  Amor: Heart,
  Cine: Popcorn,
  Comida: Utensils,
  Paseos: Sunset,
  Estrella: Star,
  Regalo: Gift,
  Foto: Camera,
  Flores: Flower2,
  Música: Music,
  Juegos: Gamepad2,
  Café: Coffee,
  Avión: Plane,
  Magia: Sparkles,
  Carta: Mail,
  Helado: IceCreamCone,
  Pizza,
  Libro: BookHeart,
  Corona: Crown,
  Luna: Moon,
  Sol: Sun,
  Gato: Cat,
  Huellas: PawPrint,
  Ticket: Pass,
  Auto: Car,
  Lugar: MapPin,
};
const emojis: Record<string, string> = {
  sushi: "🍣",
  café: "☕",
  helado: "🍦",
  chocolate: "🍫",
  pizza: "🍕",
  cena: "🍝",
  abrazo: "🤗",
  oso: "🧸",
  corazón: "💕",
  beso: "💋",
  carta: "💌",
  flor: "🌹",
  playa: "🏖️",
  viaje: "✈️",
  regalo: "🎁",
  cine: "🍿",
  pastel: "🍰",
  sorpresa: "✨",
  corona: "👑",
  diamante: "💎",
  cerdito: "🐷",
  luna: "🌙",
  cita: "🗓️",
  flores: "💐",
};
const colors = [
  "#FFDFDA",
  "#FFE2C6",
  "#F8E7BA",
  "#D6E9E1",
  "#DBEAFE",
  "#E8DFF6",
  "#F0E3D6",
  "#FBD5DE",
  "#292524",
  "#FFF1BE",
];
export function tone(color: string) {
  const rgb = color
    .slice(1)
    .match(/../g)
    ?.map((v) => parseInt(v, 16)) || [255, 255, 255];
  const light = rgb.reduce(
    (a, b, i) =>
      a +
      [0.2126, 0.7152, 0.0722][i] *
        (b / 255 <= 0.04045 ? b / 3294.6 : ((b / 255 + 0.055) / 1.055) ** 2.4),
    0,
  );
  return {
    "--tone": color,
    "--accent": light > 0.31 ? "#39222b" : light > 0.179 ? "#11090b" : "#fff",
  } as CSSProperties;
}
export function SymbolIcon({
  icon,
  size = 26,
}: {
  icon: string;
  size?: number;
}) {
  const Icon = Object.hasOwn(symbols, icon) ? symbols[icon] : null;
  return Icon ? (
    <Icon size={size} strokeWidth={1.6} />
  ) : (
    <span style={{ fontSize: size, lineHeight: 1 }}>{icon || "♡"}</span>
  );
}
const normalize = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function Picker({
  icon,
  set,
}: {
  icon: string;
  set: (v: string) => void;
}) {
  const [search, find] = useState("");
  return (
    <details className="design">
      <summary>
        <SymbolIcon icon={icon} /> Elegir icono
      </summary>
      <input
        aria-label="Buscar icono"
        placeholder="Buscar icono o emoji…"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      <div className="icons">
        {[...Object.keys(symbols).map((k) => [k, k]), ...Object.entries(emojis)]
          .filter(([name, v]) =>
            normalize(name + v).includes(normalize(search)),
          )
          .map(([name, v]) => (
            <button
              type="button"
              key={v}
              title={name}
              aria-label={name}
              aria-pressed={v === icon}
              onClick={() => set(v)}
            >
              <SymbolIcon icon={v} />
            </button>
          ))}
      </div>
    </details>
  );
}
function Visual({
  icon,
  color,
  setIcon,
  setColor,
}: {
  icon: string;
  color: string;
  setIcon: (v: string) => void;
  setColor: (v: string) => void;
}) {
  return (
    <>
      <Picker icon={icon} set={setIcon} />
      <div className="swatches">
        {colors.map((c) => (
          <button
            type="button"
            aria-label={"Color " + c}
            key={c}
            style={{ background: c }}
            aria-pressed={color.toUpperCase() === c}
            onClick={() => setColor(c)}
          />
        ))}
        <input
          aria-label="Color personalizado"
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
        />
      </div>
    </>
  );
}
export function TicketStyle({
  categories,
  ticket,
  title,
}: {
  categories: Category[];
  ticket: Ticket;
  title: string;
}) {
  const [name, choose] = useState(
    categories.find((c) => c.name === ticket.category)?.name ||
      categories[0]?.name,
  );
  const [icon, I] = useState(ticket.icon || ""),
    [color, K] = useState(ticket.color || "");
  const cat = categories.find((c) => c.name === name);
  if (!cat) return <p>Crea una categoría para continuar.</p>;
  return (
    <>
      <label>
        Categoría
        <select
          name="category"
          value={name}
          onChange={(e) => choose(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
              {!c.active ? " (inactiva)" : ""}
            </option>
          ))}
        </select>
      </label>
      <input type="hidden" name="icon" value={icon} />
      <input type="hidden" name="color" value={color} />
      <div className="ticket" style={tone(color || cat.color)}>
        <div className="row">
          <div className="stamp">
            <SymbolIcon icon={icon || cat.icon} />
          </div>
          <div>
            <small>{name}</small>
            <h2>{title || "Tu ticket"}</h2>
          </div>
        </div>
      </div>
      <Visual
        icon={icon || cat.icon}
        color={color || cat.color}
        setIcon={I}
        setColor={K}
      />
      <div className="flex flex-wrap gap-3 text-sm underline">
        {icon && (
          <button type="button" onClick={() => I("")}>
            Usar icono de categoría
          </button>
        )}
        {color && (
          <button type="button" onClick={() => K("")}>
            Usar color de categoría
          </button>
        )}
      </div>
    </>
  );
}
export function Categories({
  book,
  save,
  busy,
}: {
  book: Book;
  save: (v: Category[]) => void;
  busy: boolean;
}) {
  const [draft, D] = useState<Category>();
  const items = book.categories;
  const count = (c: Category) =>
    book.tickets.filter((t) => t.category === c.name).length;
  function move(i: number, j: number) {
    const list = items.slice();
    list.splice(j, 0, ...list.splice(i, 1));
    save(list);
  }
  if (draft) {
    const name = draft.name.trim();
    const conflict =
      !name ||
      name.toLowerCase() === "todas" ||
      items.some(
        (c) => c.id !== draft.id && c.name.toLowerCase() === name.toLowerCase(),
      );
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (conflict) return;
          const v = { ...draft, name };
          save(
            items.some((c) => c.id === v.id)
              ? items.map((c) => (c.id === v.id ? v : c))
              : [...items, v],
          );
          D(undefined);
        }}
      >
        <h2>Diseño de categoría</h2>
        <label>
          Nombre de categoría
          <input
            required
            maxLength={35}
            value={draft.name}
            onChange={(e) => D({ ...draft, name: e.target.value })}
          />
        </label>
        {name && conflict && <p>Elige otro nombre.</p>}
        <Visual
          icon={draft.icon}
          color={draft.color}
          setIcon={(icon) => D({ ...draft, icon })}
          setColor={(color) => D({ ...draft, color })}
        />
        <label>
          <input
            type="checkbox"
            checked={draft.active}
            onChange={(e) => D({ ...draft, active: e.target.checked })}
          />{" "}
          Mostrar esta categoría y sus tickets
        </label>
        <button className="primary" disabled={conflict || busy}>
          Guardar categoría
        </button>
        <button type="button" className="mt-4" onClick={() => D(undefined)}>
          Volver
        </button>
      </form>
    );
  }
  return (
    <>
      <h2>Categorías</h2>
      <p>
        Desactivar una categoría oculta sus tickets. Solo puedes eliminarla si
        está vacía.
      </p>
      <button
        className="primary mb-4"
        disabled={busy}
        onClick={() =>
          D({
            id: crypto.randomUUID(),
            name: "",
            icon: "Amor",
            color: colors[0],
            active: true,
          })
        }
      >
        <Plus />
        Crear categoría
      </button>
      {items.map((c, i) => (
        <div key={c.id} className="border-t border-rose-200 py-3">
          <button
            className="flex items-center gap-3 text-left"
            disabled={busy}
            onClick={() => D(c)}
          >
            <span
              className="rounded-xl p-2"
              style={{
                ...tone(c.color),
                background: c.color,
                color: "var(--accent)",
              }}
            >
              <SymbolIcon icon={c.icon} />
            </span>
            <span>
              <strong>{c.name}</strong> · Editar
              <br />
              {count(c)} tickets {!c.active && " · Inactiva"}
            </span>
          </button>
          <div className="flex gap-4 mt-2 text-sm">
            <button
              aria-label={"Subir " + c.name}
              disabled={busy || i === 0}
              onClick={() => move(i, i - 1)}
            >
              <ArrowUp />
            </button>
            <button
              aria-label={"Bajar " + c.name}
              disabled={busy || i === items.length - 1}
              onClick={() => move(i, i + 1)}
            >
              <ArrowDown />
            </button>
            <button
              className="ml-auto"
              disabled={busy || count(c) > 0}
              onClick={() => {
                if (confirm("¿Eliminar " + c.name + "?"))
                  save(items.filter((k) => k.id !== c.id));
              }}
            >
              Eliminar
            </button>
          </div>
        </div>
      ))}
    </>
  );
}
