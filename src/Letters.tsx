import { useEffect, useRef, useState } from "react";
import { PenLine, ImagePlus, ChevronRight } from "lucide-react";
import { db, demo, type Letter } from "./data";
import { guestToken } from "./guest";
import { Picker, SymbolIcon } from "./Design";
import { Heart } from "lucide-react";
import { motion } from "motion/react";
export function LetterNotice({
  letters,
  open,
  later,
}: {
  letters: Letter[];
  open: () => void;
  later: () => void;
}) {
  const single = letters.length === 1;
  return (
    <section className="text-center pt-6">
      <motion.div
        aria-hidden="true"
        className="envelope"
        initial={{ y: 14, rotate: -12, opacity: 0 }}
        animate={{ y: 0, rotate: -5, opacity: 1 }}
      >
        <i />
        <Heart fill="currentColor" />
      </motion.div>
      <small>Para ti, mi vida</small>
      <h2 className="!mx-auto mt-2">
        {single
          ? "Una cartita muy especial acaba de llegar a tu buzón"
          : "Tienes " + letters.length + " cartitas por abrir"}
      </h2>
      {single && <p className="my-4">{letters[0].title}</p>}
      <button className="primary" onClick={open}>
        {single ? "Abrir ahora" : "Abrir mi buzón"}
      </button>
      <button className="mt-3 p-2 underline underline-offset-4" onClick={later}>
        Leer más tarde
      </button>
    </section>
  );
}
async function compress(file: File) {
  if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024)
    throw Error("Elige una imagen de hasta 25 MB.");
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    for (const side of [1440, 1080, 800, 600]) {
      const scale = Math.min(1, side / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const src = canvas.toDataURL("image/jpeg", 0.83);
      if (src.length <= 800000) return src;
    }
    throw Error("Prueba con otra foto.");
  } finally {
    image.close();
  }
}
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Santiago",
  });
export function Letters({
  letters,
  admin,
  open,
  compose,
}: {
  letters: Letter[];
  admin: boolean;
  open: (v: Letter) => void;
  compose: () => void;
}) {
  const pending = letters.filter((l) => !l.openedAt).length;
  return (
    <section className="space-y-4">
      {pending > 0 && (
        <p>
          {pending === 1 ? "1 carta sin abrir" : pending + " cartas sin abrir"}
        </p>
      )}
      {admin && (
        <button className="primary" onClick={compose}>
          <PenLine size={19} />
          Escribir carta
        </button>
      )}
      {!letters.length && (
        <p>
          Aquí aparecerán las cartas{" "}
          {admin ? "que envíes" : "que lleguen para ti"}.
        </p>
      )}
      {letters.map((l) => (
        <button key={l.id} className="mailrow" onClick={() => open(l)}>
          <span className="stamp">
            <SymbolIcon icon={l.icon} size={32} />
          </span>
          <div className="flex-1">
            <small>{date(l.created)}</small>
            <h2>{l.title}</h2>
            <div className="text-sm font-semibold text-rose-900">
              {l.openedAt
                ? admin
                  ? "Abierta · " +
                    new Date(l.openedAt).toLocaleString("es-CL", {
                      timeZone: "America/Santiago",
                      dateStyle: "medium",
                      timeStyle: "short",
                    }) +
                    " (Chile)"
                  : "✓ Abierta"
                : admin
                  ? "Sin abrir"
                  : "● Nueva"}
            </div>
            {l.hasPhoto && <span className="text-sm">Con foto</span>}
          </div>
          <ChevronRight />
        </button>
      ))}
    </section>
  );
}
export function Compose({
  busy,
  send,
}: {
  busy: boolean;
  send: (v: Letter) => void;
}) {
  const [icon, I] = useState("💌"),
    [photo, F] = useState(""),
    [loading, L] = useState(false),
    [error, E] = useState(""),
    [review, R] = useState(false);
  const [title, T] = useState(""),
    [body, B] = useState("");
  const id = useRef(crypto.randomUUID());
  const letter = {
    id: id.current,
    title: title.trim(),
    body: body.trim(),
    icon,
    photo,
    hasPhoto: !!photo,
    created: new Date().toISOString(),
  };
  if (review)
    return (
      <>
        <ReadLetter letter={letter} />
        <p className="mt-4">
          Al enviar, la carta quedará disponible en el buzón de GetAWish.
        </p>
        <button
          className="primary"
          disabled={busy}
          onClick={() => send(letter)}
        >
          Enviar carta
        </button>
        <button className="mt-3" disabled={busy} onClick={() => R(false)}>
          Seguir editando
        </button>
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        R(true);
      }}
    >
      <h2>Escribir carta</h2>
      <label>
        Título de la carta
        <input
          required
          maxLength={100}
          placeholder="Ábreme cuando…"
          value={title}
          onChange={(e) => T(e.target.value)}
        />
      </label>
      <Picker icon={icon} set={I} />
      <label>
        Tu carta
        <textarea
          rows={7}
          required
          maxLength={10000}
          value={body}
          onChange={(e) => B(e.target.value)}
          placeholder="Mi vida, hoy quería decirte…"
        />
      </label>
      <label className="pill cursor-pointer">
        <ImagePlus size={18} />
        {loading
          ? "Preparando foto…"
          : photo
            ? "Cambiar foto"
            : "Añadir foto (opcional)"}
        <input
          className="sr-only"
          type="file"
          accept="image/*"
          disabled={loading}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = "";
            L(true);
            E("");
            try {
              F(await compress(file));
            } catch {
              E(
                "No se pudo preparar la imagen. Prueba con un JPG o PNG de hasta 25 MB.",
              );
            } finally {
              L(false);
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {photo && (
        <>
          <img className="rounded-xl max-h-48" src={photo} alt="Foto adjunta" />
          <button type="button" onClick={() => F("")}>
            Quitar foto
          </button>
        </>
      )}
      <button
        disabled={loading || !letter.title || !letter.body}
        className="primary"
      >
        Revisar carta
      </button>
    </form>
  );
}
export function ReadLetter({ letter: l }: { letter: Letter }) {
  const paper = useRef<HTMLElement>(null);
  const [exporting, setExporting] = useState("");
  const [problem, setProblem] = useState(false);
  const [src, S] = useState(l.photo),
    [failed, E] = useState(false);
  useEffect(() => {
    if (!l.hasPhoto || l.photo || demo || !db) return;
    let live = true;
    db.rpc("letter_photo", { letter_id: l.id, token: guestToken() }).then(
      ({ data, error }) => {
        if (live) {
          if (error || !data) E(true);
          else S(data);
        }
      },
    );
    return () => {
      live = false;
    };
  }, [l]);
  return (
    <section className="paper" ref={paper}>
      <SymbolIcon icon={l.icon} size={38} />
      <small>{date(l.created)}</small>
      <h2>{l.title}</h2>
      <p>{l.body}</p>
      {l.hasPhoto &&
        (src ? (
          <img
            src={src}
            alt="Foto de la carta"
            className="mt-5 rounded-xl w-full"
          />
        ) : (
          <p>
            {failed
              ? "No se pudo cargar la foto. Vuelve a abrir la carta."
              : "Cargando foto…"}
          </p>
        ))}
      <div className="mt-6 border-t border-rose-200 pt-4 print:hidden">
        <small>Guardar carta</small>
        <div className="flex gap-2 flex-wrap my-3">
          {(["PDF", "PNG", "JPG"] as const).map((format) => (
            <button
              key={format}
              type="button"
              className="pill"
              disabled={!!exporting || (!!l.hasPhoto && !src)}
              onClick={async () => {
                setExporting(format);
                setProblem(false);
                try {
                  const svg = paper.current?.querySelector("svg");
                  const { downloadLetter } = await import("./exportLetter");
                  await downloadLetter(l, format, src, svg);
                } catch {
                  setProblem(true);
                } finally {
                  setExporting("");
                }
              }}
            >
              {exporting === format ? "Preparando…" : format}
            </button>
          ))}
        </div>
        <div className="text-sm">
          PDF de 4 × 6 pulgadas. Si hay varias páginas, las imágenes se
          descargan juntas en un ZIP.
        </div>
        {problem && (
          <div role="alert">
            No se pudo preparar la carta. Vuelve a intentarlo.
          </div>
        )}
      </div>
    </section>
  );
}
