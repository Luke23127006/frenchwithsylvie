"use client";

import * as React from "react";
import { format } from "date-fns";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export interface DatePickerTimeProps {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}

function parseLocalDate(datePart: string | undefined): Date | undefined {
  if (!datePart) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function formatDatePart(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function DatePickerTime({ value, onChange, disabled }: DatePickerTimeProps) {
  const [open, setOpen] = React.useState(false);

  const [datePart, rawTimePart] = value ? value.split("T") : [undefined, undefined];
  const selectedDate = parseLocalDate(datePart);
  const timeStr = rawTimePart ? rawTimePart.slice(0, 5) : "10:30";

  const handleDateSelect = (newDate: Date | undefined) => {
    if (!newDate) return;
    setOpen(false);
    onChange?.(`${formatDatePart(newDate)}T${timeStr || "00:00"}`);
  };

  const handleTimeChange = (nextTime: string) => {
    const baseDate = selectedDate ?? new Date();
    onChange?.(`${formatDatePart(baseDate)}T${nextTime || "00:00"}`);
  };

  return (
    <div className="flex flex-row gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="date-picker-optional">Date</Label>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              id="date-picker-optional"
              className="w-48 justify-between font-normal"
              disabled={disabled}
            >
              {selectedDate ? format(selectedDate, "PPP") : "Select date"}
              <ChevronDownIcon className="h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto overflow-hidden p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              onSelect={handleDateSelect}
            />
          </PopoverContent>
        </Popover>
      </div>
      <div className="flex flex-col gap-2 w-32">
        <Label htmlFor="time-picker-optional">Time</Label>
        <Input
          type="time"
          id="time-picker-optional"
          value={timeStr}
          onChange={(e) => handleTimeChange(e.target.value)}
          disabled={disabled}
          className="appearance-none bg-background [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
        />
      </div>
    </div>
  );
}
