import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { EventCard } from "../EventCard";

const event = {
  summary: "Zahnarzt",
  start: { dateTime: "2026-05-18T10:00:00" },
  end: { dateTime: "2026-05-18T11:00:00" },
  personId: "calendar.mama",
};

test("renders event title", () => {
  render(<EventCard event={event} color="#3b82f6" />);
  expect(screen.getByText("Zahnarzt")).toBeInTheDocument();
});

test("renders formatted start time", () => {
  render(<EventCard event={event} color="#3b82f6" />);
  expect(screen.getByText(/10:00/)).toBeInTheDocument();
});

test("renders all-day event without time", () => {
  const allDay = { ...event, start: { date: "2026-05-18" }, end: { date: "2026-05-19" } };
  render(<EventCard event={allDay} color="#3b82f6" />);
  expect(screen.getByText(/ganztägig/i)).toBeInTheDocument();
});
