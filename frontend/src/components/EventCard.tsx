import type { CalendarEvent } from "@/lib/types";

interface Props {
  event: CalendarEvent;
  color: string;
}

function formatTime(dt?: string, date?: string): string {
  if (date && !dt) return "ganztägig";
  if (!dt) return "";
  return new Date(dt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

export function EventCard({ event, color }: Props) {
  const time = formatTime(event.start.dateTime, event.start.date);
  return (
    <div className="flex gap-2 py-1">
      <div className="w-1 rounded-full flex-shrink-0 mt-1" style={{ backgroundColor: color }} />
      <div>
        <div className="text-sm font-semibold text-gray-800 leading-tight">{event.summary}</div>
        <div className="text-xs text-gray-400">{time}</div>
      </div>
    </div>
  );
}
