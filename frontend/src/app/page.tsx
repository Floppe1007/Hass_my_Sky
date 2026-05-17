"use client";

import { useEffect, useState, useCallback } from "react";
import type { AppConfig, CalendarEvent, Chore, WeatherState } from "@/lib/types";
import {
  fetchConfig, fetchCalendar, fetchWeather,
  fetchChores, addChore, toggleChore, deleteChore,
} from "@/lib/ha-api";
import { WeatherBar } from "@/components/WeatherBar";
import { FamilyColumn } from "@/components/FamilyColumn";
import { PhotoBackground } from "@/components/PhotoBackground";

const POLL_MS = 60_000;
const CHORE_POLL_MS = 30_000;

export default function Home() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [eventsByPerson, setEventsByPerson] = useState<Record<string, CalendarEvent[]>>({});
  const [weather, setWeather] = useState<WeatherState | null>(null);
  const [chores, setChores] = useState<Chore[]>([]);

  // Load config once
  useEffect(() => {
    fetchConfig().then(setConfig).catch(console.error);
  }, []);

  // Poll calendar + weather
  const refreshStates = useCallback(async () => {
    if (!config) return;
    try {
      const [weatherData, ...eventArrays] = await Promise.all([
        fetchWeather(),
        ...config.persons.map((p) => fetchCalendar(p.calendar_entity)),
      ]);
      setWeather(weatherData);
      const map: Record<string, CalendarEvent[]> = {};
      config.persons.forEach((p, i) => { map[p.id] = eventArrays[i]; });
      setEventsByPerson(map);
    } catch (e) {
      console.error(e);
    }
  }, [config]);

  useEffect(() => {
    refreshStates();
    const id = setInterval(refreshStates, POLL_MS);
    return () => clearInterval(id);
  }, [refreshStates]);

  // Poll chores
  const refreshChores = useCallback(async () => {
    try { setChores(await fetchChores()); } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    refreshChores();
    const id = setInterval(refreshChores, CHORE_POLL_MS);
    return () => clearInterval(id);
  }, [refreshChores]);

  const handleToggle = async (id: string) => {
    const updated = await toggleChore(id);
    setChores((prev) => prev.map((c) => (c.id === id ? updated : c)));
  };

  const handleDelete = async (id: string) => {
    await deleteChore(id);
    setChores((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAdd = async (personId: string, title: string) => {
    const chore = await addChore(personId, title);
    setChores((prev) => [...prev, chore]);
  };

  if (!config) {
    return (
      <div className="flex h-screen items-center justify-center text-gray-400 text-lg">
        Verbinde mit Home Assistant…
      </div>
    );
  }

  return (
    <div className="relative h-screen flex flex-col overflow-hidden bg-gray-50">
      <PhotoBackground />
      <WeatherBar weather={weather} />
      <div
        className="flex-1 grid gap-4 p-4 overflow-hidden"
        style={{ gridTemplateColumns: `repeat(${config.persons.length}, 1fr)` }}
      >
        {config.persons.map((person) => (
          <FamilyColumn
            key={person.id}
            person={person}
            events={eventsByPerson[person.id] ?? []}
            chores={chores.filter((c) => c.person_id === person.id)}
            onToggleChore={handleToggle}
            onDeleteChore={handleDelete}
            onAddChore={handleAdd}
          />
        ))}
      </div>
    </div>
  );
}
