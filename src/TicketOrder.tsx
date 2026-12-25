import { useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { GripVertical } from "lucide-react";
import type { Ticket } from "./data";

function Row({
  ticket,
  index,
  count,
  move,
  busy,
}: {
  ticket: Ticket;
  index: number;
  count: number;
  move: (to: number) => void;
  busy: boolean;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={ticket.id}
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      className="relative flex items-center gap-2 rounded-xl border border-rose-100 bg-white py-2 pr-2"
      whileDrag={{ boxShadow: "0 6px 20px #49242c24" }}
    >
      <span
        aria-hidden="true"
        className="touch-none cursor-grab select-none p-2 text-rose-800"
        onPointerDown={(e) => {
          if (!busy) controls.start(e);
        }}
      >
        <GripVertical />
      </span>
      <div className="min-w-0 flex-1">
        <strong className="text-sm">{ticket.title}</strong>
        <div className="text-xs">
          {ticket.category}
          {!ticket.active ? " · Inactivo" : ""}
        </div>
      </div>
      <select
        aria-label={"Posición de " + ticket.title}
        disabled={busy}
        style={{ width: "4.5rem", margin: 0 }}
        value={index + 1}
        onChange={(e) => move(Number(e.target.value) - 1)}
      >
        {Array.from({ length: count }, (_, i) => (
          <option key={i}>{i + 1}</option>
        ))}
      </select>
    </Reorder.Item>
  );
}

export function TicketOrder({
  tickets,
  save,
  busy,
}: {
  tickets: Ticket[];
  save: (ids: string[], previous: string[]) => void;
  busy: boolean;
}) {
  const [previous] = useState(() => tickets.map((t) => t.id));
  const [ids, setIds] = useState(previous);
  const byId = new Map(tickets.map((t) => [t.id, t]));
  function move(from: number, to: number) {
    const next = ids.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    setIds(next);
  }
  return (
    <>
      <h2>Ordenar tickets</h2>
      <p>
        Arrastra desde los puntos o selecciona un número para mover el ticket a
        esa posición.
      </p>
      <Reorder.Group
        axis="y"
        values={ids}
        onReorder={setIds}
        layoutScroll
        className="mt-4 max-h-[48dvh] overflow-y-auto space-y-2 overscroll-contain"
      >
        {ids.map((id, i) => (
          <Row
            key={id}
            ticket={byId.get(id)!}
            index={i}
            count={ids.length}
            move={(to) => move(i, to)}
            busy={busy}
          />
        ))}
      </Reorder.Group>
      <button
        className="primary"
        disabled={busy || ids.every((v, i) => previous[i] === v)}
        onClick={() => save(ids, previous)}
      >
        Guardar orden
      </button>
    </>
  );
}
