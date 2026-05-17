export interface Person {
  id: string;
  name: string;
  color: string;
  avatar: string;
  calendar_entity: string;
}

export interface CalendarEvent {
  summary: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  personId: string;
}

export interface Chore {
  id: string;
  person_id: string;
  title: string;
  completed: boolean;
  created_at: string;
}

export interface WeatherState {
  temperature: number | null;
  condition: string;
}

export interface AppConfig {
  persons: Person[];
  weather_entity: string;
}
