"use client";

import { useEffect, useState } from "react";
import type { WeatherState } from "@/lib/types";

const CONDITION_ICONS: Record<string, string> = {
  sunny: "☀️", clear: "☀️", partlycloudy: "⛅", cloudy: "☁️",
  rainy: "🌧️", pouring: "🌧️", snowy: "❄️", windy: "💨",
  lightning: "⛈️", fog: "🌫️",
};

interface Props {
  weather: Pick<WeatherState, "temperature" | "condition"> | null;
}

export function WeatherBar({ weather }: Props) {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hh = time.getHours().toString().padStart(2, "0");
  const mm = time.getMinutes().toString().padStart(2, "0");
  const dateStr = time.toLocaleDateString("de-DE", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const icon = weather ? (CONDITION_ICONS[weather.condition] ?? "🌡️") : "";
  const temp = weather?.temperature != null ? `${weather.temperature}°C` : "—";

  return (
    <div className="flex items-center justify-between px-6 py-3 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="flex items-baseline gap-4">
        <span data-testid="clock" className="text-4xl font-black text-gray-900 tabular-nums">
          {hh}:{mm}
        </span>
        <span className="text-sm text-gray-500">{dateStr}</span>
      </div>
      {weather && (
        <div className="flex items-center gap-2 text-gray-700">
          <span className="text-2xl">{icon}</span>
          <span className="text-lg font-semibold">{temp}</span>
          <span className="text-sm text-gray-400 capitalize">{weather.condition}</span>
        </div>
      )}
    </div>
  );
}
