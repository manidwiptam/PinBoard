import { useDraggable } from "@dnd-kit/core";
import { Paperclip, Pin } from "lucide-react";

const COLOR_STYLES = {
  yellow: "bg-[#fef08a] border-[#fde047] text-stone-800",
  pink: "bg-[#fbcfe8] border-[#f9a8d4] text-stone-800",
  blue: "bg-[#bae6fd] border-[#7dd3fc] text-stone-800",
  cream: "bg-[#fef3c7] border-[#fde68a] text-stone-800",
};

const PRIORITY_BADGE = {
  urgent: "bg-red-600 text-white",
  high: "bg-amber-600 text-white",
  normal: "bg-stone-700/15 text-stone-700",
};

const ROTATIONS = [-2, 1.5, -1, 2, -1.5, 1];

export default function NoticeCard({ notice, onSelect, canDrag = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: String(notice.id),
    disabled: !canDrag,
  });

  const colorClass = COLOR_STYLES[notice.color] || COLOR_STYLES.yellow;
  const priorityClass = PRIORITY_BADGE[notice.priority] || PRIORITY_BADGE.normal;
  const rotation = ROTATIONS[notice.id % ROTATIONS.length];

  const translateStyle = transform
    ? `translate3d(${transform.x}px, ${transform.y}px, 0) rotate(${rotation}deg)`
    : `rotate(${rotation}deg)`;

  return (
    <article
      ref={setNodeRef}
      {...(canDrag ? listeners : {})}
      {...(canDrag ? attributes : {})}
      onClick={() => onSelect(notice)}
      style={{
        left: `${notice.pos_x}px`,
        top: `${notice.pos_y}px`,
        transform: translateStyle,
      }}
      className={`
        absolute w-64 sm:w-72 p-4 pt-5 rounded-sm border select-none
        ${canDrag ? "cursor-grab active:cursor-grabbing touch-none" : "cursor-pointer"}
        ${isDragging ? "z-40 shadow-[0_18px_32px_rgba(0,0,0,0.45)] scale-[1.03]" : "shadow-[0_6px_14px_rgba(0,0,0,0.28)] hover:shadow-[0_12px_24px_rgba(0,0,0,0.38)] hover:z-30"}
        ${!isDragging ? "transition-shadow duration-150" : ""}
        ${colorClass}
        ${notice.is_pinned ? "ring-2 ring-red-500/70 z-20" : "z-10"}
      `}
    >
      {/* Pushpin decoration */}
      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none">
        {notice.is_pinned ? (
          <span
            title="Pinned Notice"
            className="w-6 h-6 rounded-full bg-red-600 border-2 border-red-200 shadow-md flex items-center justify-center"
          >
            <Pin className="w-3.5 h-3.5 text-white fill-white" />
          </span>
        ) : (
          <span className="w-4 h-4 rounded-full bg-stone-500/80 border border-stone-200 shadow-sm" />
        )}
      </div>

      {/* Header badges */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 truncate">
          {notice.category || "General"}
        </span>
        {notice.priority && notice.priority !== "normal" && (
          <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${priorityClass}`}>
            {notice.priority}
          </span>
        )}
      </div>

      {/* Title & snippet */}
      <h3 className="font-bold text-base leading-snug mb-1.5 line-clamp-2">
        {notice.title}
      </h3>
      <p className="text-xs text-stone-700/90 leading-relaxed line-clamp-4 mb-3">
        {notice.description}
      </p>

      {/* Footer metadata */}
      <div className="flex items-center justify-between pt-2 border-t border-black/10 text-[11px] text-stone-600">
        <span className="truncate max-w-[140px]">
          {notice.target_years_label || "All Years"}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {notice.has_attachment && (
            <span className="inline-flex items-center gap-0.5 font-medium text-stone-700">
              <Paperclip className="w-3 h-3" />
              File
            </span>
          )}
          <span>{notice.created_date}</span>
        </div>
      </div>
    </article>
  );
}
