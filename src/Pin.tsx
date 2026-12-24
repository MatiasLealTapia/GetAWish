import { unlock } from "./guest";
import { useState } from "react";
import { db } from "./data";
import { Delete } from "lucide-react";

export function Pin({
  edit = false,
  done,
}: {
  edit?: boolean;
  done: (pin: string) => void;
}) {
  const [code, set] = useState(""),
    [repeat, confirm] = useState(""),
    [busy, wait] = useState(false),
    [message, say] = useState("");
  const field = (label: string, value: string, change: (s: string) => void) => (
    <label>
      {label}
      <input
        type="password"
        inputMode="numeric"
        pattern="[0-9]{6}"
        maxLength={6}
        autoComplete="off"
        required
        className="text-center tracking-[.6em]"
        value={value}
        onChange={(e) => change(e.target.value.replace(/\D/g, ""))}
      />
    </label>
  );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || !db) return;
        if (edit && code !== repeat) {
          say("Los PIN no coinciden. Vuelve a escribirlos.");
          return;
        }
        wait(true);
        say("");
        try {
          const { data, error } = await db.rpc(
            edit ? "set_gift_pin" : "open_gift",
            { code },
          );
          if (error) throw error;
          if (!edit) {
            if (!data?.token) {
              say(
                data?.error === "blocked"
                  ? "Demasiados intentos. Espera 15 minutos."
                  : "No se pudo abrir el regalo. Revisa los seis dígitos.",
              );
              set("");
              return;
            }
            unlock(data.token);
          }
          done(edit ? code : "");
        } catch {
          say("No se pudo conectar. Intenta nuevamente.");
        } finally {
          wait(false);
        }
      }}
    >
      {edit && (
        <>
          <h2>PIN del regalo</h2>
          <p>
            Elige seis dígitos. Al guardarlos se cerrará la sesión del regalo.
            Puedes volver a cambiar el PIN aquí.
          </p>
        </>
      )}
      {field(edit ? "Nuevo PIN" : "Ingresa tu PIN de seis dígitos", code, set)}
      {edit ? (
        field("Repite el PIN", repeat, confirm)
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {"123456789"
            .split("")
            .concat(["", "0", "⌫"])
            .map((k) =>
              k ? (
                <button
                  key={k}
                  type="button"
                  className="pill justify-center bg-white/60 min-h-11"
                  aria-label={k === "⌫" ? "Borrar dígito" : k}
                  onClick={() =>
                    set(k === "⌫" ? code.slice(0, -1) : (code + k).slice(0, 6))
                  }
                >
                  {k === "⌫" ? <Delete size={20} /> : k}
                </button>
              ) : (
                <span key="empty" />
              ),
            )}
        </div>
      )}
      {message && <p role="alert">{message}</p>}
      <button
        className="primary"
        disabled={busy || code.length !== 6 || (edit && repeat.length !== 6)}
      >
        {busy ? "Un momento…" : edit ? "Guardar PIN" : "Descubrir mis regalos"}
      </button>
    </form>
  );
}
