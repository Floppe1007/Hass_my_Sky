"use client";

import { useState } from "react";
import type { CalendarEvent, Chore, Person } from "@/lib/types";
import { EventCard } from "./EventCard";
import { ChoreItem } from "./ChoreItem";

interface Props {
  person: Person;
  events: CalendarEvent[];
  chores: Chore[];
  onToggleChore: (id: string) => void;
  onDeleteChore: (id: string) => void;
  onAddChore: (personId: string, title: string) => void;
}

export function FamilyColumn({ person, events, chores, onToggleChore, onDeleteChore, onAddChore }: Props) {
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (trimmed) {
      onAddChore(person.id, trimmed);
      setNewTitle("");
      setAdding(false);
    }
  };

  return (
    <div
      className="flex flex-col gap-2 rounded-xl p-4 overflow-y-auto"
      style={{ backgroundColor: `${person.color}15`, borderTop: `3px solid ${person.color}` }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xl">{person.avatar}</span>
        <span className="font-bold text-sm uppercase tracking-wide" style={{ color: person.color }}>
          {person.name}
        </span>
      </div>

      {/* Events */}
      <div className="flex flex-col gap-0.5">
        {events.length === 0 && (
          <p className="text-xs text-gray-400 italic">Keine Termine heute</p>
        )}
        {events.map((e, i) => (
          <EventCard key={i} event={e} color={person.color} />
        ))}
      </div>

      {/* Chores */}
      <div className="mt-2 border-t border-current/10 pt-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Aufgaben</p>
        {chores.map((c) => (
          <ChoreItem key={c.id} chore={c} onToggle={onToggleChore} onDelete={onDeleteChore} />
        ))}

        {adding ? (
          <form onSubmit={handleSubmit} className="mt-1 flex gap-1">
            <input
              autoFocus
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="flex-1 text-sm border rounded px-2 py-0.5 outline-none"
              placeholder="Neue Aufgabe..."
            />
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="mt-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            +
          </button>
        )}
      </div>
    </div>
  );
}
