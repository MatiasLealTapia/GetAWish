import { useState } from "react";
import { MessageCircle, Plus } from "lucide-react";
import type { Book, Claim } from "./data";

type Button = { label: string; text: string; ticket: string };
export type Reminders = { phone: string; buttons: Button[] };
const sample = {
  label: "Recordarte este plan",
  text: "Amor, ¿cuándo hacemos realidad nuestro plan de {regalo}? 💕",
  ticket: "",
};
export function Editor({
  book,
  save,
  busy,
}: {
  book: Book;
  save: (v: Reminders) => void;
  busy: boolean;
}) {
  const [phone, setPhone] = useState(book.reminders?.phone || "");
  const [buttons, setButtons] = useState(
    book.reminders?.buttons.length ? book.reminders.buttons : [sample],
  );
  const digits = phone.replace(/[^0-9]/g, "");
  const valid =
    (!phone && !buttons.length) ||
    (/^\+?[\d ()-]+$/.test(phone) && /^[1-9]\d{6,14}$/.test(digits));
  function change(i: number, patch: Partial<Button>) {
    setButtons(buttons.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid)
          save({
            phone: digits,
            buttons: buttons.map((b) => ({
              ...b,
              label: b.label.trim(),
              text: b.text.trim(),
            })),
          });
      }}
    >
      <h2>WhatsApp</h2>
      <p>
        Elige qué botones verá en sus canjes pendientes y confirmados. Ella
        decide cuándo enviar el mensaje.
      </p>
      <label>
        Tu número con código de país
        <input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+56 9 XXXX XXXX"
          required={!!buttons.length}
        />
      </label>
      {!valid && phone && (
        <p role="alert">Revisa el número y el código de país.</p>
      )}
      <p>
        Usa <b>{"{regalo}"}</b> para incluir el título del ticket y{" "}
        <b>{"{fecha}"}</b> para la fecha propuesta. Si falta, aparecerá «fecha
        por acordar».
      </p>
      {buttons.map((b, i) => (
        <fieldset
          key={i}
          className="mt-5 border-t border-rose-200 pt-3 min-w-0"
        >
          <div className="flex justify-between">
            <strong>Botón {i + 1}</strong>
            <button
              type="button"
              className="underline"
              onClick={() => setButtons(buttons.filter((_, j) => i !== j))}
            >
              Quitar
            </button>
          </div>
          <label>
            Mostrar en
            <select
              value={b.ticket}
              onChange={(e) => change(i, { ticket: e.target.value })}
            >
              <option value="">Todos los regalos</option>
              {book.tickets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Título del botón
            <input
              required
              maxLength={48}
              value={b.label}
              onChange={(e) => change(i, { label: e.target.value })}
            />
          </label>
          <label>
            Mensaje de WhatsApp
            <textarea
              required
              maxLength={1000}
              rows={3}
              value={b.text}
              onChange={(e) => change(i, { text: e.target.value })}
            />
          </label>
        </fieldset>
      ))}
      <button
        type="button"
        className="pill mt-3"
        onClick={() =>
          setButtons([...buttons, { ticket: "", label: "", text: "" }])
        }
      >
        <Plus size={18} />
        Añadir botón
      </button>
      <button
        className="primary"
        disabled={
          busy ||
          !valid ||
          buttons.some((b) => !b.text.trim() || !b.label.trim())
        }
      >
        Guardar recordatorios
      </button>
    </form>
  );
}
export function Links({
  settings,
  claim,
  preview,
}: {
  settings?: Reminders;
  claim: Claim;
  preview: boolean;
}) {
  if (!settings?.phone || claim.status === "Entregado") return null;
  const list = settings.buttons.filter(
    (b) => !b.ticket || b.ticket === claim.idTicket,
  );
  if (!list.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-4">
      {list.map((b, i) => {
        const message = b.text.replace(/\{(fecha|regalo)\}/g, (_, key) =>
          key === "regalo"
            ? claim.title
            : claim.date
              ? claim.date.split("-").reverse().join("/")
              : "fecha por acordar",
        );
        const label = (
          <>
            <MessageCircle size={19} className="shrink-0" />
            {b.label}
          </>
        );
        const style = "pill text-emerald-900 bg-emerald-50 cursor-pointer";
        return preview ? (
          <details key={i}>
            <summary className={style}>{label}</summary>
            <p className="p-2">{message}</p>
          </details>
        ) : (
          <a
            key={i}
            className={style}
            href={
              "https://wa.me/" +
              settings.phone +
              "?text=" +
              encodeURIComponent(message)
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            {label}
          </a>
        );
      })}
    </div>
  );
}
