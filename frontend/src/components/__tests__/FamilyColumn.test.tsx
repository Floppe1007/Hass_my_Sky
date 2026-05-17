import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { FamilyColumn } from "../FamilyColumn";

const person = { id: "mama", name: "Mama", color: "#3b82f6", avatar: "👩", calendar_entity: "calendar.mama" };
const events = [
  { summary: "Zahnarzt", start: { dateTime: "2026-05-18T10:00:00" }, end: { dateTime: "2026-05-18T11:00:00" }, personId: "calendar.mama" },
];
const chores = [
  { id: "c1", person_id: "mama", title: "Wäsche", completed: false, created_at: "" },
];

test("renders person name and avatar", () => {
  render(<FamilyColumn person={person} events={events} chores={chores} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={jest.fn()} />);
  expect(screen.getByText("Mama")).toBeInTheDocument();
  expect(screen.getByText("👩")).toBeInTheDocument();
});

test("renders event title", () => {
  render(<FamilyColumn person={person} events={events} chores={chores} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={jest.fn()} />);
  expect(screen.getByText("Zahnarzt")).toBeInTheDocument();
});

test("renders chore title", () => {
  render(<FamilyColumn person={person} events={events} chores={chores} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={jest.fn()} />);
  expect(screen.getByText("Wäsche")).toBeInTheDocument();
});

test("calls onAddChore when submitted", () => {
  const onAdd = jest.fn();
  render(<FamilyColumn person={person} events={events} chores={[]} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={onAdd} />);
  fireEvent.click(screen.getByText("+"));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Neue Aufgabe" } });
  fireEvent.submit(input.closest("form")!);
  expect(onAdd).toHaveBeenCalledWith("mama", "Neue Aufgabe");
});
