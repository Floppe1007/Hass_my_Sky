import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { WeatherBar } from "../WeatherBar";

const weather = { temperature: 22, condition: "sunny" };

test("renders temperature", () => {
  render(<WeatherBar weather={weather} />);
  expect(screen.getByText(/22/)).toBeInTheDocument();
});

test("renders condition", () => {
  render(<WeatherBar weather={weather} />);
  expect(screen.getByText(/sunny/i)).toBeInTheDocument();
});

test("renders current time", () => {
  render(<WeatherBar weather={weather} />);
  // time element exists — format HH:MM
  const timeEl = document.querySelector("[data-testid='clock']");
  expect(timeEl).not.toBeNull();
  expect(timeEl!.textContent).toMatch(/\d{2}:\d{2}/);
});

test("renders null temperature gracefully", () => {
  render(<WeatherBar weather={{ temperature: null, condition: "unknown" }} />);
  expect(screen.getByText(/—/)).toBeInTheDocument();
});
