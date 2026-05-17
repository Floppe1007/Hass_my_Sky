import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChoreItem } from "../ChoreItem";

const chore = { id: "1", person_id: "mama", title: "Wäsche", completed: false, created_at: "" };

test("renders chore title", () => {
  render(<ChoreItem chore={chore} onToggle={jest.fn()} onDelete={jest.fn()} />);
  expect(screen.getByText("Wäsche")).toBeInTheDocument();
});

test("calls onToggle when clicked", () => {
  const onToggle = jest.fn();
  render(<ChoreItem chore={chore} onToggle={onToggle} onDelete={jest.fn()} />);
  fireEvent.click(screen.getByRole("checkbox"));
  expect(onToggle).toHaveBeenCalledWith("1");
});

test("shows completed state with strikethrough", () => {
  const done = { ...chore, completed: true };
  render(<ChoreItem chore={done} onToggle={jest.fn()} onDelete={jest.fn()} />);
  const title = screen.getByText("Wäsche");
  expect(title.className).toContain("line-through");
});
