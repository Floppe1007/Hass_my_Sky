"use client";

import { useEffect, useState } from "react";
import { fetchMediaList } from "@/lib/ha-api";

const ROTATE_MS = 5 * 60 * 1000; // 5 minutes

export function PhotoBackground() {
  const [files, setFiles] = useState<string[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    fetchMediaList().then(setFiles).catch(() => {});
  }, []);

  useEffect(() => {
    if (files.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % files.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [files]);

  if (files.length === 0) return null;

  const src = `/api/familienkalender/media/${encodeURIComponent(files[index])}`;

  return (
    <div
      className="pointer-events-none fixed inset-0 bg-cover bg-center transition-opacity duration-1000"
      style={{ backgroundImage: `url(${src})`, opacity: 0.12 }}
      aria-hidden
    />
  );
}
