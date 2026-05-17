import type { AppConfig, CalendarEvent, Chore, WeatherState } from "./types";

export async function fetchConfig(): Promise<AppConfig> {
  const res = await fetch("/api/familienkalender/config");
  if (!res.ok) throw new Error("Failed to fetch config");
  return res.json();
}

export async function fetchCalendar(entityId: string): Promise<CalendarEvent[]> {
  const res = await fetch(`/api/familienkalender/calendar/${entityId}`);
  if (!res.ok) return [];
  const events: Omit<CalendarEvent, "personId">[] = await res.json();
  return events.map((e) => ({ ...e, personId: entityId }));
}

export async function fetchWeather(): Promise<WeatherState> {
  const res = await fetch("/api/familienkalender/weather");
  if (!res.ok) throw new Error("Failed to fetch weather");
  return res.json();
}

export async function fetchChores(): Promise<Chore[]> {
  const res = await fetch("/api/familienkalender/chores");
  if (!res.ok) throw new Error("Failed to fetch chores");
  return res.json();
}

export async function addChore(personId: string, title: string): Promise<Chore> {
  const res = await fetch("/api/familienkalender/chores", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ person_id: personId, title }),
  });
  if (!res.ok) throw new Error("Failed to add chore");
  return res.json();
}

export async function toggleChore(id: string): Promise<Chore> {
  const res = await fetch(`/api/familienkalender/chores/${id}`, { method: "PATCH" });
  if (!res.ok) throw new Error("Failed to toggle chore");
  return res.json();
}

export async function deleteChore(id: string): Promise<void> {
  const res = await fetch(`/api/familienkalender/chores/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete chore");
}

export async function fetchMediaList(): Promise<string[]> {
  const res = await fetch("/api/familienkalender/media");
  if (!res.ok) return [];
  return res.json();
}
