import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { DatePickerTime } from "../components/ui/date-picker-time";
import { AssigneePicker } from "../components/dashboard/AssigneePicker";
import type { StudentSummary } from "../lib/types";

describe("DatePickerTime", () => {
  it("does not fire onChange on initial render or parent re-render", () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <DatePickerTime value="2026-12-27T08:00" onChange={onChange} />
    );

    expect(onChange).not.toHaveBeenCalled();

    rerender(<DatePickerTime value="2026-12-27T08:00" onChange={jest.fn()} />);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("emits updated YYYY-MM-DDTHH:mm value when time input changes", () => {
    const onChange = jest.fn();
    render(<DatePickerTime value="2026-12-27T08:00" onChange={onChange} />);

    const timeInput = screen.getByLabelText("Time");
    fireEvent.change(timeInput, { target: { value: "14:45" } });

    expect(onChange).toHaveBeenCalledWith("2026-12-27T14:45");
  });
});

describe("AssigneePicker", () => {
  const students: StudentSummary[] = [
    { id: "s1", full_name: "Luke Test", username: "luke" },
    { id: "s2", full_name: "Phuong Anh", username: "phuonganh" },
  ];

  it("filters students by search query and toggles selection", () => {
    const onChange = jest.fn();
    render(
      <AssigneePicker students={students} selectedIds={["s1"]} onChange={onChange} />
    );

    expect(screen.getByText("1 selected")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Search students..."), {
      target: { value: "phuong" },
    });

    expect(screen.queryByText(/Luke Test/)).not.toBeInTheDocument();
    expect(screen.getByText(/Phuong Anh/)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Phuong Anh/));
    expect(onChange).toHaveBeenCalledWith(["s1", "s2"]);
  });
});
