import { DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import NoticeCard from "./NoticeCard";

export default function Corkboard({ notices, onSelectNotice, canDrag = false, onMoveNotice }) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  // Compute canvas dimensions so all free-positioned cards remain scrollable and reachable
  const maxX = notices.reduce((max, n) => Math.max(max, (n.pos_x || 0) + 320), 1100);
  const maxY = notices.reduce((max, n) => Math.max(max, (n.pos_y || 0) + 280), 680);

  function handleDragEnd(event) {
    if (!canDrag || !onMoveNotice) return;
    const { active, delta } = event;
    if (!delta || (delta.x === 0 && delta.y === 0)) return;

    const notice = notices.find((n) => String(n.id) === String(active.id));
    if (!notice) return;

    const nextX = Math.max(16, Math.round((notice.pos_x || 40) + delta.x));
    const nextY = Math.max(16, Math.round((notice.pos_y || 40) + delta.y));
    onMoveNotice(notice.id, nextX, nextY);
  }

  return (
    <div className="flex-1 p-3 sm:p-5 bg-[#13291e] flex flex-col">
      <div className="flex-1 rounded-lg corkboard-frame corkboard-surface overflow-auto">
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div
            className="relative"
            style={{
              minWidth: `${maxX}px`,
              minHeight: `${maxY}px`,
            }}
          >
            {notices.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <div className="bg-black/25 text-emerald-100 px-6 py-4 rounded-lg border border-emerald-200/15 text-center">
                  <p className="font-semibold">No notices pinned right now</p>
                  <p className="text-xs text-emerald-200/70 mt-1">
                    Check back later for campus announcements.
                  </p>
                </div>
              </div>
            ) : (
              notices.map((notice) => (
                <NoticeCard
                  key={notice.id}
                  notice={notice}
                  onSelect={onSelectNotice}
                  canDrag={canDrag}
                />
              ))
            )}
          </div>
        </DndContext>
      </div>
    </div>
  );
}
