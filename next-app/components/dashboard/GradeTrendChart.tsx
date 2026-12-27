"use client";

import { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format, subDays, startOfYear, isAfter, isBefore } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";

interface SubmissionData {
  id: string;
  assignment_title: string;
  submitted_at: string;
  numeric_grade: number | null;
}

interface GradeTrendChartProps {
  data: SubmissionData[];
}

export default function GradeTrendChart({ data }: GradeTrendChartProps) {
  const [range, setRange] = useState("all_time");
  const [customStart, setCustomStart] = useState<Date>();
  const [customEnd, setCustomEnd] = useState<Date>();

  const filteredData = useMemo(() => {
    let filtered = [...data];
    const now = new Date();

    if (range === "last_7_days") {
      const threshold = subDays(now, 7);
      filtered = filtered.filter((d) => isAfter(new Date(d.submitted_at), threshold));
    } else if (range === "last_30_days") {
      const threshold = subDays(now, 30);
      filtered = filtered.filter((d) => isAfter(new Date(d.submitted_at), threshold));
    } else if (range === "this_year") {
      const threshold = startOfYear(now);
      filtered = filtered.filter((d) => isAfter(new Date(d.submitted_at), threshold));
    } else if (range === "custom" && customStart && customEnd) {
      const start = new Date(customStart);
      const end = new Date(customEnd);
      end.setHours(23, 59, 59, 999);

      filtered = filtered.filter((d) => {
        const date = new Date(d.submitted_at);
        return isAfter(date, start) && isBefore(date, end);
      });
    }

    return filtered.map((sub) => ({
      ...sub,
      dateFormatted: format(new Date(sub.submitted_at), "MMM dd, yyyy"),
    }));
  }, [data, range, customStart, customEnd]);

  const gradedData = filteredData.filter((d) => d.numeric_grade !== null);
  const averageScore =
    gradedData.length > 0
      ? gradedData.reduce((acc, curr) => acc + curr.numeric_grade!, 0) / gradedData.length
      : 0;

  return (
    <div className="space-y-4">
      <div className="flex w-full flex-col items-start justify-between gap-4 print:hidden md:flex-row md:items-end">
        <div className="flex flex-col items-end gap-4 sm:flex-row">
          <div className="w-[200px] space-y-1.5">
            <Label>Time Range</Label>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" sideOffset={4}>
                <SelectItem value="all_time">All Time</SelectItem>
                <SelectItem value="last_7_days">Last 7 Days</SelectItem>
                <SelectItem value="last_30_days">Last 30 Days</SelectItem>
                <SelectItem value="this_year">This Year</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {range === "custom" && (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="relative rounded-md border bg-muted/20 p-2">
                <span className="absolute -top-2.5 left-2 bg-card px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Start
                </span>
                <DatePicker date={customStart} setDate={setCustomStart} />
              </div>
              <div className="relative rounded-md border bg-muted/20 p-2">
                <span className="absolute -top-2.5 left-2 bg-card px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  End
                </span>
                <DatePicker date={customEnd} setDate={setCustomEnd} />
              </div>
            </div>
          )}
        </div>

        <div className="pb-1 text-right">
          <p className="text-sm text-muted-foreground">Range Average</p>
          <p className="font-heading text-2xl font-bold text-primary">
            {gradedData.length > 0 ? averageScore.toFixed(2) : "N/A"}
          </p>
        </div>
      </div>

      <div className="mt-4 h-[300px] w-full print:mt-0 print:h-[250px]">
        {filteredData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={filteredData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="dateFormatted"
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                tickMargin={10}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  color: "var(--popover-foreground)",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  boxShadow: "0 8px 20px -4px rgb(0 0 0 / 0.14)",
                }}
                labelStyle={{
                  fontWeight: 600,
                  color: "var(--popover-foreground)",
                  marginBottom: "4px",
                }}
                formatter={(value, _name, item) => [
                  value === null || value === undefined ? "Not Graded" : `${value}/100`,
                  (item?.payload as { assignment_title?: string } | undefined)
                    ?.assignment_title ?? "Assignment",
                ]}
              />
              <Line
                type="monotone"
                dataKey="numeric_grade"
                stroke="var(--chart-1)"
                strokeWidth={3}
                dot={{
                  r: 4,
                  fill: "var(--chart-1)",
                  strokeWidth: 2,
                  stroke: "var(--card)",
                }}
                activeDot={{ r: 6, fill: "var(--chart-2)" }}
                connectNulls={true}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-lg border border-dashed text-muted-foreground">
            No submissions found in this time range.
          </div>
        )}
      </div>
    </div>
  );
}
