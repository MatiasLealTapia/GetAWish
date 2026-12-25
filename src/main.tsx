import { Categories, SymbolIcon, TicketStyle, tone } from "./Design";
import { Letters, ReadLetter, Compose, LetterNotice } from "./Letters";
import type { Letter } from "./data";
import { Editor, Links } from "./WhatsApp";
import { guestToken } from "./guest";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig, motion } from "motion/react";
import {
  Heart,
  Ticket as Pass,
  Gift,
  Lock,
  ArrowRight,
  Plus,
  SlidersHorizontal,
  CalendarHeart,
  X,
  Mail,
  LogOut,
  RefreshCw,
  Check,
  MessageCircle,
  Eye,
} from "lucide-react";
import { GiftQR } from "./GiftQR";
import {
  db,
  demo,
  simulate,
  request,
  today,
  remaining,
  type Ticket,
  type Book,
} from "./data";
import "./style.css";

const blank: Ticket = {
  id: "",
  title: "",
  body: "",
  category: "Especial",
  limit: 1,
  unlock: "",
  secret: false,
  active: true,
};
const date = (d: string) => d.split("-").reverse().join("/");
function Sheet({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" aria-label="Cerrar" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
import { Pin } from "./Pin";
import { TicketOrder } from "./TicketOrder";
const login = location.pathname === "/admin";
function App({ snapshot, exit }: { snapshot?: Book; exit?: () => void } = {}) {
  const [letter, selectLetter] = useState<Letter>();
  const [deferred, defer] = useState<Set<string>>(new Set());
  const [ticketTitle, Title] = useState("");
  const [preview, setPreview] = useState(false);
  const [ready, setReady] = useState(demo || !db || !!snapshot);

  const [saved, setSaved] = useState("");
  const [book, B] = useState<Book | undefined>(snapshot),
    [page, P] = useState("Tickets"),
    [cat, C] = useState("Todas"),
    [modal, M] = useState(""),
    [selected, S] = useState(blank),
    [busy, W] = useState(false),
    [error, E] = useState(""),
    [auth, A] = useState(demo || !!snapshot),
    [opened, O] = useState(
      !!snapshot || login || sessionStorage.getItem("open") === "yes",
    ),
    [success, H] = useState("");
  async function run(action = "read", payload = {}, after?: () => void) {
    if (busy) return;
    W(true);
    E("");
    try {
      const result = snapshot
        ? simulate(book!, action, payload)
        : await request(action, payload);
      if (!book && !demo && result.admin) P("Gestionar");
      B(result);
      after?.();
      return result;
    } catch (e) {
      E((e as Error).message);
    } finally {
      W(false);
    }
  }
  useEffect(() => {
    if (snapshot) return;
    if (demo) {
      void run();
      return;
    }
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, session) => {
      if (!session) setSaved("");
      if (session && !login) {
        location.replace("/admin");
        return;
      }
      const signed = !!session || (!login && !!guestToken());
      setReady(true);
      A(signed);
      if (signed) O(true);
      if (!signed) {
        B(undefined);
        setPreview(false);
        M("");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (auth && !demo && !book && !busy && !error) void run();
  }, [auth, busy, error, book]);
  const close = () => {
    M("");
    E("");
  };
  const unread = book?.letters.filter((l) => !l.openedAt) ?? [];
  const fresh = unread.filter((l) => !deferred.has(l.id));
  const later = () =>
    defer((prev) => new Set([...prev, ...fresh.map((l) => l.id)]));
  const openLetter = (l: Letter) => {
    if (busy) return;
    selectLetter(l);
    M("readLetter");
    if (!book?.admin && !l.openedAt) void run("open_letter", { id: l.id });
  };
  useEffect(() => {
    if (!book || book.admin || snapshot || demo || busy || modal || !db) return;
    let stopped = false,
      checking = false;
    const check = async () => {
      if (document.hidden || stopped || checking || !db) return;
      const token = guestToken();
      if (!token) return;
      checking = true;
      try {
        const { data, error } = await db.rpc("guest_wish", {
          token,
          op: "letter_status",
          payload: {},
        });
        if (stopped || error || !data) return;
        if (data.error === "expired") {
          location.reload();
          return;
        }
        if (
          data.total !== book.letters.length ||
          data.unread !== unread.length
        ) {
          const updated = await request();
          if (!stopped) B(updated);
        }
      } catch {
        /* Retry on the next tick if offline. */
      } finally {
        checking = false;
      }
    };
    const timer = window.setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [book, busy, modal, snapshot, unread.length]);
  const msg = error && (
    <p role="alert" className="my-3 text-red-800">
      {error}
    </p>
  );
  const header = (
    <header>
      <button
        className="brand"
        onClick={() => {
          P(book?.admin && !demo ? "Gestionar" : "Tickets");
          C("Todas");
        }}
      >
        <Heart fill="currentColor" />
        GetAWish
      </button>
      <div className="flex items-center gap-4">
        {demo && <small>Demo local</small>}
        {!auth && ready && !login && (
          <a className="text-sm underline underline-offset-4" href="/admin">
            Administrar
          </a>
        )}
        {book && !snapshot && (
          <button title="Actualizar" onClick={() => run()}>
            <RefreshCw size={18} />
          </button>
        )}
        {db && auth && !snapshot && (
          <button
            title="Salir"
            onClick={async () => {
              const token = login ? null : guestToken();
              if (token) {
                await db?.rpc("guest_wish", {
                  token,
                  op: "logout",
                  payload: {},
                });
              } else await db?.auth.signOut();
              location.reload();
            }}
          >
            <LogOut size={19} />
          </button>
        )}
      </div>
    </header>
  );
  if (!ready || (auth && !demo && !book && !error))
    return (
      <main role="status" className="welcome">
        Cargando…
      </main>
    );
  if (preview && book?.admin)
    return (
      <App
        snapshot={{
          ...book,
          admin: false,
          tickets: book.tickets
            .filter(
              (t) =>
                t.active &&
                book.categories.some((c) => c.active && c.name === t.category),
            )
            .map((t) =>
              t.secret || t.unlock > today()
                ? {
                    ...t,
                    color: t.color || book.categories.find(
                      (c) => c.name === t.category,
                    )?.color || "#FFDFDA",
                    category: "Especial",
                  }
                : t,
            ),
        }}
        exit={() => {
          setPreview(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  if (!opened || !book)
    return (
      <>
        {header}
        <main className="welcome">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {!opened && !login && (
              <>
                <div className="envelope">
                  <i />
                  <Heart fill="currentColor" />
                </div>
                <small>UNA SORPRESA PARA TI</small>
                <h1>
                  Te tengo
                  <br />
                  <em>un regalo</em>
                </h1>
              </>
            )}
            {login && !auth && <h2>Administrar regalos</h2>}
            {!opened ? (
              <button
                className="primary"
                onClick={() => {
                  O(true);
                  sessionStorage.setItem("open", "yes");
                }}
              >
                Abrir mi regalo <ArrowRight />
              </button>
            ) : !db && !demo ? (
              <p>Falta configurar Supabase para activar la cuponera.</p>
            ) : !auth && !login ? (
              <>
                <h2>Tu regalo te espera</h2>
                <Pin done={() => A(true)} />
              </>
            ) : !auth ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  W(true);
                  try {
                    const r = await db!.auth.signInWithPassword({
                      email: String(f.get("email")),
                      password: String(f.get("password")),
                    });
                    if (!r.error) A(true);
                    E(r.error ? "Revisa tu correo y contraseña." : "");
                  } finally {
                    W(false);
                  }
                }}
              >
                <label>
                  Correo de administrador
                  <input
                    required
                    name="email"
                    type="email"
                    autoComplete="username"
                  />
                </label>
                <label>
                  Contraseña
                  <input
                    required
                    type="password"
                    name="password"
                    autoComplete="current-password"
                  />
                </label>
                <button disabled={busy} className="primary">
                  Entrar
                </button>
              </form>
            ) : (
              <button className="primary" disabled={busy} onClick={() => run()}>
                {busy ? "Abriendo…" : "Reintentar"}
              </button>
            )}
            {login && !auth && (
              <a className="inline-block mt-4" href="/">
                Volver al regalo
              </a>
            )}
            {msg}
          </motion.div>
        </main>
      </>
    );
  const admin = page === "Gestionar" && book.admin;
  const linked = book.claims.filter((c) => c.idTicket === selected.id);
  const active = book.categories.filter((c) => c.active);
  const categories = ["Todas", ...active.map((c) => c.name)];
  if (
    !categories.includes("Especial") &&
    book.tickets.some((t) => t.secret || t.unlock > today())
  )
    categories.push("Especial");
  const list = book.tickets.filter(
    (t) =>
      admin ||
      (t.active &&
        (!book.admin || active.some((c) => c.name === t.category)) &&
        (cat === "Todas" || cat === t.category)),
  );
  const edit = (t: Ticket) => {
    Title(t.title);
    S(t);
    M("edit");
  };
  const nav = [
    ["Tickets", Pass],
    ["Canjes", CalendarHeart],
    ["Cartas", Mail],
    ...(book.admin ? [["Gestionar", SlidersHorizontal] as const] : []),
  ] as const;
  return (
    <>
      {header}
      <main>
        {snapshot && (
          <aside className="sticky top-2 z-10 rounded-2xl bg-rose-950 text-white px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <strong>Vista previa</strong>
              <div className="text-xs">Los cambios no se guardan</div>
            </div>
            <button className="text-sm underline" onClick={exit}>
              Volver a Gestionar
            </button>
          </aside>
        )}
        {!modal && msg}
        {page === "Tickets" ? (
          <section className="intro">
            <small>TU CUPONERA PERSONAL</small>
            <h1>
              {book.name} <em>♡</em>
            </h1>
            <p>{book.letter}</p>
          </section>
        ) : (
          <h1 className="my-8">{page}</h1>
        )}
        {page === "Cartas" && (
          <Letters
            admin={book.admin}
            letters={book.letters}
            open={openLetter}
            compose={() => M("compose")}
          />
        )}
        {admin && (
          <div className="flex gap-3 flex-wrap mb-6">
            <button
              disabled={busy}
              className="pill"
              onClick={() => {
                setPreview(true);
                window.scrollTo(0, 0);
              }}
            >
              <Eye size={18} /> Vista previa
            </button>
            <button
              className="pill"
              disabled={busy || book.tickets.length < 2}
              onClick={() => M("order")}
            >
              Ordenar tickets
            </button>
            <button className="pill" onClick={() => M("categories")}>
              Categorías
            </button>
            <button
              disabled={!book.categories.length}
              className="primary"
              onClick={() => edit(blank)}
            >
              <Plus />
              Crear ticket
            </button>
            <button className="pill" onClick={() => M("reminders")}>
              <MessageCircle size={18} />
              WhatsApp
            </button>
            <button className="pill" onClick={() => M("letter")}>
              <Mail /> Dedicatoria
            </button>
            {!demo && (
              <button
                className="pill"
                onClick={() => {
                  M("pin");
                }}
              >
                Cambiar PIN
              </button>
            )}
            {saved && <span role="status">PIN guardado</span>}
            <button className="pill" onClick={() => M("qr")}>
              Generar QR
            </button>
          </div>
        )}
        {page === "Tickets" && (
          <div className="filters">
            {categories.map((c) => (
              <button
                key={c}
                className={cat === c ? "chosen" : ""}
                onClick={() => C(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        {(admin || page === "Tickets") && (
          <section className="grid gap-5 md:grid-cols-2">
            {list.map((t, i) => {
              const left = remaining(book, t),
                locked = t.unlock > today(),
                hidden = !admin && (locked || t.secret);
              const category = book.categories.find(
                (c) => c.name === t.category,
              );
              const color = t.color || category?.color || "#FFDFDA";
              return (
                <motion.button
                  key={t.id}
                  className="ticket"
                  style={tone(color)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={!admin && (locked || left <= 0)}
                  onClick={() => {
                    if (admin) return edit(t);
                    S(t);
                    M("redeem");
                  }}
                >
                  <div className="row">
                    <div className="stamp">
                      {hidden ? (
                        locked ? (
                          <Lock />
                        ) : (
                          <Gift />
                        )
                      ) : (
                        <SymbolIcon
                          icon={t.icon || category?.icon || "Estrella"}
                          size={36}
                        />
                      )}
                    </div>
                    <div>
                      <small>
                        {hidden ? "SORPRESA" : t.category} · Nº{" "}
                        {String(i + 1).padStart(2, "0")}
                      </small>
                      <h2>{hidden ? "Regalo secreto" : t.title}</h2>
                    </div>
                  </div>
                  <footer>
                    <span>
                      {!t.active
                        ? "Inactivo"
                        : locked
                          ? "Desde " + date(t.unlock)
                          : left === Infinity
                            ? "Usos ilimitados"
                            : left <= 0
                              ? "Agotado"
                              : left === 1
                                ? "1 uso disponible"
                                : left + " usos disponibles"}
                    </span>
                    <b>
                      {admin
                        ? "Editar"
                        : locked
                          ? "Bloqueado"
                          : left <= 0
                            ? "Usado"
                            : t.secret
                              ? "Descubrir"
                              : "Ver ticket"}{" "}
                      <ArrowRight size={16} />
                    </b>
                  </footer>
                </motion.button>
              );
            })}
            {!list.length && <p>Aún no hay tickets aquí.</p>}
          </section>
        )}
        {(admin || page === "Canjes") && (
          <section className="my-8 space-y-4">
            {admin && <h2>Canjes recibidos</h2>}
            {!book.claims.length && <p>Aún no hay canjes.</p>}
            {book.claims.map((c) => (
              <article key={c.id}>
                <small>
                  {c.status} · {date(c.created)}
                </small>
                <h2>{c.title}</h2>
                {c.date && <p>Fecha propuesta · {date(c.date)}</p>}
                <p>{c.body}</p>
                <p>{c.note}</p>
                {!book.admin && (
                  <Links
                    settings={book.reminders}
                    claim={c}
                    preview={!!snapshot}
                  />
                )}
                {admin && c.status !== "Entregado" && (
                  <button
                    className="pill mt-3"
                    disabled={busy}
                    onClick={() =>
                      run("status", {
                        id: c.id,
                        status:
                          c.status === "Pendiente" ? "Confirmado" : "Entregado",
                      })
                    }
                  >
                    {c.status === "Pendiente"
                      ? "Confirmar"
                      : "Marcar entregado"}
                  </button>
                )}
                {c.status === "Entregado" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run("memory", {
                        id: c.id,
                        memory: new FormData(e.currentTarget).get("memory"),
                      });
                    }}
                  >
                    <label>
                      Recuerdo compartido
                      <textarea
                        defaultValue={c.memory}
                        name="memory"
                        maxLength={800}
                      />
                    </label>
                    <button className="pill" disabled={busy}>
                      Guardar recuerdo
                    </button>
                  </form>
                )}
                {book.admin && (
                  <button
                    type="button"
                    className="pill mt-4 text-red-800"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          "¿Quitar el canje de «" +
                            c.title +
                            "» del " +
                            date(c.created) +
                            "?\n\nSe borrarán su mensaje y su recuerdo. Si el ticket tiene usos limitados, se recuperará un uso. Esta acción no se puede deshacer.",
                        )
                      )
                        void run("remove_claim", { id: c.id });
                    }}
                  >
                    Quitar canje
                  </button>
                )}
              </article>
            ))}
          </section>
        )}
      </main>
      <nav>
        {nav.map(([name, Icon]) => (
          <button
            className={page === name ? "current" : ""}
            key={name}
            onClick={() => {
              P(name);
              C("Todas");
              window.scrollTo(0, 0);
              void run();
            }}
          >
            <span className="relative">
              <Icon size={21} />
              {name === "Cartas" && !book.admin && unread.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-3 -top-2 min-w-4 px-1 rounded-full bg-rose-700 text-white text-[11px]"
                >
                  {unread.length}
                </span>
              )}
            </span>
            {name}
          </button>
        ))}
      </nav>
      {!book.admin && !modal && !busy && !error && fresh.length > 0 && (
        <Sheet close={later}>
          <LetterNotice
            letters={fresh}
            later={later}
            open={() => {
              later();
              if (fresh.length === 1) openLetter(fresh[0]);
              else {
                P("Cartas");
                window.scrollTo(0, 0);
              }
            }}
          />
        </Sheet>
      )}
      {modal && (
        <Sheet close={close}>
          {modal === "order" && admin && (
            <TicketOrder
              tickets={book.tickets}
              busy={busy}
              save={(ids, previous) =>
                run("order_tickets", { ids, previous }, close)
              }
            />
          )}
          {modal === "categories" && admin && (
            <Categories
              book={book}
              busy={busy}
              save={(categories) =>
                run("categories", { categories, previous: book.categories })
              }
            />
          )}
          {modal === "compose" && book.admin && (
            <Compose busy={busy} send={(v) => run("send_letter", v, close)} />
          )}
          {modal === "readLetter" && letter && <ReadLetter letter={letter} />}
          {modal === "edit" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run(
                  "save",
                  {
                    ...Object.fromEntries(f),
                    id: selected.id || crypto.randomUUID(),
                    limit: Number(f.get("limit")),
                    secret: f.has("secret"),
                    active: f.has("active"),
                  },
                  close,
                );
              }}
            >
              <h2>{selected.id ? "Editar" : "Crear"} ticket</h2>
              <label>
                Título
                <input
                  name="title"
                  required
                  pattern=".*\S.*"
                  maxLength={65}
                  value={ticketTitle}
                  onChange={(e) => Title(e.target.value)}
                />
              </label>
              <label>
                Descripción
                <textarea
                  name="body"
                  required
                  maxLength={500}
                  defaultValue={selected.body}
                />
              </label>
              <TicketStyle
                categories={book.categories}
                ticket={selected}
                title={ticketTitle}
              />
              <label>
                Usos totales (0 para ilimitados)
                <input
                  type="number"
                  min="0"
                  max="999"
                  name="limit"
                  required
                  defaultValue={selected.limit}
                />
              </label>
              <label>
                Disponible desde
                <input
                  type="date"
                  name="unlock"
                  defaultValue={selected.unlock}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  name="secret"
                  defaultChecked={selected.secret}
                />{" "}
                Sorpresa hasta canjear
              </label>
              <label>
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={selected.active}
                />{" "}
                Visible en la cuponera
              </label>
              <button disabled={busy} className="primary">
                Guardar ticket
              </button>
              {admin && selected.id && (
                <section className="border-t mt-5 pt-4">
                  {linked.length > 0 && (
                    <p>
                      Para eliminar este ticket, primero quita{" "}
                      {linked.length === 1
                        ? "su canje"
                        : "sus " + linked.length + " canjes"}{" "}
                      en Canjes, incluidos los entregados.
                    </p>
                  )}
                  <button
                    type="button"
                    className="pill mt-3 text-red-800"
                    disabled={busy || linked.length > 0}
                    onClick={() => {
                      if (
                        window.confirm(
                          "¿Eliminar el ticket «" +
                            selected.title +
                            "»?\n\nTambién se quitarán los botones de WhatsApp exclusivos de este ticket. Esta acción no se puede deshacer.",
                        )
                      )
                        void run("delete_ticket", { id: selected.id }, close);
                    }}
                  >
                    Eliminar ticket
                  </button>
                </section>
              )}
            </form>
          )}
          {modal === "reminders" && admin && (
            <Editor
              book={book}
              busy={busy}
              save={(v) => run("reminders", v, close)}
            />
          )}
          {modal === "letter" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(
                  "profile",
                  Object.fromEntries(new FormData(e.currentTarget)),
                  close,
                );
              }}
            >
              <h2>Dedicatoria</h2>
              <label>
                Saludo
                <input
                  name="name"
                  required
                  defaultValue={book.name}
                  maxLength={40}
                />
              </label>
              <label>
                Tu mensaje
                <textarea
                  required
                  name="letter"
                  defaultValue={book.letter}
                  maxLength={600}
                />
              </label>
              <button className="primary" disabled={busy}>
                Guardar
              </button>
            </form>
          )}
          {modal === "pin" && (
            <Pin
              edit
              done={(code) => {
                M("qr");
                setSaved(code);
              }}
            />
          )}
          {modal === "qr" && admin && (
            <GiftQR pin={saved} change={() => M("pin")} />
          )}
          {modal === "redeem" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const b = await run("redeem", {
                  id: selected.id,
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                });
                if (b) {
                  H(b.claims[0].title);
                  M("done");
                }
              }}
            >
              <Gift size={42} />
              <h2>{selected.secret ? "Regalo sorpresa" : selected.title}</h2>
              <p>
                {selected.secret
                  ? "Al confirmar usarás un ticket y descubrirás tu regalo."
                  : selected.body}
              </p>
              <label>
                Fecha propuesta (opcional)
                <input type="date" name="date" min={today()} />
              </label>
              <label>
                Mensaje (opcional)
                <textarea name="note" maxLength={400} />
              </label>
              {book.admin && !demo ? (
                <p>Solo la cuenta destinataria puede canjear.</p>
              ) : (
                <button disabled={busy} className="primary">
                  {busy ? "Canjeando…" : "Confirmar canje"} <Heart size={18} />
                </button>
              )}
            </form>
          )}
          {modal === "done" && (
            <>
              <Check size={44} />
              <h2>¡Regalo canjeado!</h2>
              <p>{success}</p>
              <button
                className="primary"
                onClick={() => {
                  close();
                  P("Canjes");
                }}
              >
                Ver mis canjes
              </button>
            </>
          )}
          {msg}
        </Sheet>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
