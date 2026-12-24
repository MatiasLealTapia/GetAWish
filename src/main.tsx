import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig, motion } from "motion/react";
import {
  Heart,
  Ticket as Pass,
  Popcorn,
  Utensils,
  Coffee,
  Sunset,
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
  Star,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  db,
  demo,
  request,
  today,
  remaining,
  type Ticket,
  type Book,
} from "./data";
import "./style.css";
const categories = ["Todas", "Cine", "Comida", "Paseos", "Especial"];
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
function App() {
  const [login, setLogin] = useState(false);
  const [saved, setSaved] = useState(false);
  const [book, B] = useState<Book>(),
    [page, P] = useState("Tickets"),
    [cat, C] = useState("Todas"),
    [modal, M] = useState(""),
    [selected, S] = useState(blank),
    [busy, W] = useState(false),
    [error, E] = useState(""),
    [auth, A] = useState(demo),
    [opened, O] = useState(sessionStorage.getItem("open") === "yes"),
    [success, H] = useState("");
  async function run(action = "read", payload = {}, after?: () => void) {
    if (busy) return;
    W(true);
    E("");
    try {
      const result = await request(action, payload);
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
    if (demo) {
      void run();
      return;
    }
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, session) => {
      A(!!session || !!localStorage.getItem("wish-session"));
      if (!session && !localStorage.getItem("wish-session")) B(undefined);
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
          P("Tickets");
          C("Todas");
        }}
      >
        <Heart fill="currentColor" />
        GetAWish
      </button>
      <div className="flex items-center gap-4">
        {demo && <small>Demo local</small>}
        {book && (
          <button title="Actualizar" onClick={() => run()}>
            <RefreshCw size={18} />
          </button>
        )}
        {db && auth && (
          <button
            title="Salir"
            onClick={async () => {
              const token = localStorage.getItem("wish-session");
              if (token) {
                await db?.rpc("guest_wish", {
                  token,
                  op: "logout",
                  payload: {},
                });
                localStorage.removeItem("wish-session");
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
  if (!opened || !book)
    return (
      <>
        {header}
        <main className="welcome">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {(!opened || auth) && (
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
                <button
                  className="mt-5 text-sm underline"
                  onClick={() => setLogin(true)}
                >
                  Administrar
                </button>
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
                  Correo de invitación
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
              <button
                className="mt-4"
                onClick={() => {
                  setLogin(false);
                  E("");
                }}
              >
                Volver al PIN
              </button>
            )}
            {msg}
          </motion.div>
        </main>
      </>
    );
  const admin = page === "Gestionar" && book.admin;
  const list = book.tickets.filter(
    (t) => admin || (t.active && (cat === "Todas" || cat === t.category)),
  );
  const edit = (t: Ticket) => {
    S(t);
    M("edit");
  };
  const nav = [
    ["Tickets", Pass],
    ["Canjes", CalendarHeart],
    ...(book.admin ? [["Gestionar", SlidersHorizontal] as const] : []),
  ] as const;
  return (
    <>
      {header}
      <main>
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
        {admin && (
          <div className="flex gap-3 flex-wrap mb-6">
            <button className="primary" onClick={() => edit(blank)}>
              <Plus />
              Crear ticket
            </button>
            <button className="pill" onClick={() => M("letter")}>
              <Mail /> Dedicatoria
            </button>
            {!demo && (
              <button
                className="pill"
                onClick={() => {
                  setSaved(false);
                  M("pin");
                }}
              >
                Cambiar PIN
              </button>
            )}
            {saved && <span role="status">PIN guardado</span>}
            <button className="pill" onClick={() => M("qr")}>
              QR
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
        {page !== "Canjes" && (
          <section className="grid gap-5 md:grid-cols-2">
            {list.map((t, i) => {
              const left = remaining(book, t),
                locked = t.unlock > today(),
                hidden = !admin && (locked || t.secret);
              const Icon = hidden
                ? locked
                  ? Lock
                  : Gift
                : t.category === "Paseos"
                  ? Sunset
                  : t.category === "Cine"
                    ? Popcorn
                    : t.category === "Comida"
                      ? t.title.includes("Café")
                        ? Coffee
                        : Utensils
                      : Star;
              return (
                <motion.button
                  key={t.id}
                  className={"ticket tone" + (i % 4)}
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
                      <Icon strokeWidth={1.45} size={39} />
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
        {page !== "Tickets" && (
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
            <Icon size={21} />
            {name}
          </button>
        ))}
      </nav>
      {modal && (
        <Sheet close={close}>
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
                  defaultValue={selected.title}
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
              <label>
                Categoría
                <select name="category" defaultValue={selected.category}>
                  {categories.slice(1).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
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
            </form>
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
              done={() => {
                close();
                setSaved(true);
              }}
            />
          )}
          {modal === "qr" && (
            <>
              <h2>Acceso a GetAWish</h2>
              {demo || location.hostname === "localhost" ? (
                <p>
                  El QR estará disponible al publicar con Supabase. La demo solo
                  guarda cambios en este navegador.
                </p>
              ) : (
                <>
                  <QRCodeSVG
                    className="my-5 mx-auto"
                    size={220}
                    marginSize={4}
                    value={location.origin}
                  />
                  <p>
                    El QR abre la aplicación. El PIN se comparte por separado.
                  </p>
                  <button className="primary" onClick={() => window.print()}>
                    Imprimir QR
                  </button>
                </>
              )}
            </>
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
