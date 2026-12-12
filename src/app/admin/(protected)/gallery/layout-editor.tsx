"use client";

import { useActionState, useState } from "react";
import { MAX_FEATURED, type EditorData, type LayoutPainting } from "@/modules/gallery3d/layout-editor";
import { move, toggleFeatured } from "@/modules/gallery3d/layout-edits";
import { saveLayout, type LayoutState } from "./actions";

const small = "border-charcoal/20 hover:border-charcoal min-h-10 border px-3 text-sm disabled:opacity-40";

function Thumb({ painting, cloudName }: { painting: LayoutPainting; cloudName: string }) {
  if (!painting.thumbId || !cloudName) return <span className="bg-charcoal/10 size-12 shrink-0" aria-hidden="true" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://res.cloudinary.com/${cloudName}/image/upload/c_fill,w_96,h_96,q_auto,f_auto/${painting.thumbId}`}
      alt=""
      width={48}
      height={48}
      className="size-12 shrink-0 object-cover"
    />
  );
}

type RowProps = {
  painting: LayoutPainting;
  index: number;
  count: number;
  cloudName: string;
  onMove: (index: number, delta: -1 | 1) => void;
  extra: React.ReactNode;
};

function Row({ painting, index, count, cloudName, onMove, extra }: RowProps) {
  return (
    <li className="border-charcoal/10 flex flex-wrap items-center gap-3 border-b py-3">
      <span className="text-graphite w-6 text-right text-sm tabular-nums">{index + 1}</span>
      <Thumb painting={painting} cloudName={cloudName} />
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{painting.title}</span>
      <span className="flex w-full flex-wrap gap-2 pl-9 sm:w-auto sm:pl-0">
        <button
          type="button"
          className={small}
          disabled={index === 0}
          aria-label={`Move ${painting.title} up`}
          onClick={() => onMove(index, -1)}
        >
          Up
        </button>
        <button
          type="button"
          className={small}
          disabled={index === count - 1}
          aria-label={`Move ${painting.title} down`}
          onClick={() => onMove(index, 1)}
        >
          Down
        </button>
        {extra}
      </span>
    </li>
  );
}

export function LayoutEditor({ data, cloudName }: { data: EditorData; cloudName: string }) {
  const [rooms, setRooms] = useState(data.rooms);
  const [featured, setFeatured] = useState(data.featured);
  const [state, action, pending] = useActionState<LayoutState, FormData>(saveLayout, {});
  const byId = new Map(rooms.flatMap((r) => r.paintings).map((p) => [p.id, p]));
  const wall = featured.flatMap((id) => byId.get(id) ?? []);

  function moveInRoom(roomId: string, index: number, delta: -1 | 1) {
    setRooms((all) => all.map((r) => (r.id === roomId ? { ...r, paintings: move(r.paintings, index, delta) } : r)));
  }

  function featureButton(p: LayoutPainting) {
    const on = featured.includes(p.id);
    return (
      <button
        type="button"
        className={small}
        aria-pressed={on}
        disabled={!on && featured.length >= MAX_FEATURED}
        aria-label={`${on ? "Remove" : "Add"} ${p.title} ${on ? "from" : "to"} the featured wall`}
        onClick={() => setFeatured((f) => toggleFeatured(f, p.id, MAX_FEATURED))}
      >
        {on ? "On featured wall" : "Feature"}
      </button>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-12">
      {rooms.map((r) => (
        <input key={r.id} type="hidden" name={`room:${r.id}`} value={r.paintings.map((p) => p.id).join(",")} />
      ))}
      <input type="hidden" name="featured" value={featured.join(",")} />

      <section aria-labelledby="featured-wall">
        <h2 id="featured-wall" className="text-section">
          Featured wall
        </h2>
        <p className="text-graphite mt-2 text-sm">
          Up to {MAX_FEATURED} paintings. {featured.length} chosen. Featured paintings hang only here, not in their
          room.
        </p>
        {wall.length === 0 ? (
          <p className="text-graphite mt-4">No paintings chosen. Press Feature next to a painting below.</p>
        ) : (
          <ol className="mt-3">
            {wall.map((p, i) => (
              <Row
                key={p.id}
                painting={p}
                index={i}
                count={wall.length}
                cloudName={cloudName}
                onMove={(index, delta) => setFeatured((f) => move(f, index, delta))}
                extra={featureButton(p)}
              />
            ))}
          </ol>
        )}
      </section>

      {rooms.map((room) => (
        <section key={room.id} aria-labelledby={`room-${room.slug}`}>
          <h2 id={`room-${room.slug}`} className="text-section">
            {room.title}
          </h2>
          {room.paintings.length === 0 ? (
            <p className="text-graphite mt-3">No published paintings in this room yet.</p>
          ) : (
            <ol className="mt-3">
              {room.paintings.map((p, i) => (
                <Row
                  key={p.id}
                  painting={p}
                  index={i}
                  count={room.paintings.length}
                  cloudName={cloudName}
                  onMove={(index, delta) => moveInRoom(room.id, index, delta)}
                  extra={featureButton(p)}
                />
              ))}
            </ol>
          )}
        </section>
      ))}

      <div className="bg-wall border-charcoal/10 sticky bottom-0 flex flex-wrap items-center gap-4 border-t py-4">
        <button type="submit" disabled={pending} className="bg-charcoal px-6 py-3 text-sm font-medium text-white">
          {pending ? "Saving…" : "Save gallery order"}
        </button>
        <p role="status" aria-live="polite" className="text-sm">
          {state.ok ? "Saved. The 3D gallery now shows this order." : null}
        </p>
        {state.error ? (
          <p role="alert" className="text-sm text-[#a3341f]">
            {state.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
