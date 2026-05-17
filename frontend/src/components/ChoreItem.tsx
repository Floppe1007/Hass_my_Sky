"use client";

import { useRef } from "react";
import type { Chore } from "@/lib/types";

interface Props {
  chore: Chore;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ChoreItem({ chore, onToggle, onDelete }: Props) {
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePointerDown = () => {
    pressTimer.current = setTimeout(() => onDelete(chore.id), 600);
  };

  const handlePointerUp = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  return (
    <div className="flex items-center gap-2 py-0.5">
      <input
        type="checkbox"
        role="checkbox"
        checked={chore.completed}
        onChange={() => onToggle(chore.id)}
        className="w-4 h-4 rounded cursor-pointer accent-current"
      />
      <span
        className={`text-sm ${chore.completed ? "line-through text-gray-400" : "text-gray-700"}`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {chore.title}
      </span>
    </div>
  );
}
