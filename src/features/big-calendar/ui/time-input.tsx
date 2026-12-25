// TimeInput: hour / minute / AM-PM picker built on shadcn Select (replaces the React Aria TimeField, same props and value shape)
import { forwardRef } from "react";

import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// The time the calendar stores: 24-hour clock
export type TimeValue = { readonly hour: number; readonly minute: number };

type TTimeInputProps = {
  readonly id?: string;
  readonly className?: string;
  readonly value?: TimeValue | null;
  readonly onChange?: (value: TimeValue | null) => void;
  // 12 shows 1-12 with AM/PM; 24 shows 0-23
  readonly hourCycle?: 12 | 24;
  // "hour" hides the minute picker
  readonly granularity?: "hour" | "minute";
  readonly disabled?: boolean;
  readonly "data-invalid"?: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

// Keeps a number inside a range (guards against bad values coming from outside)
const clamp = (n: number, min: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(min, Math.trunc(n))) : min);

const TimeInput = forwardRef<HTMLDivElement, TTimeInputProps>(
  ({ id, className, value, onChange, hourCycle = 12, granularity = "minute", disabled, "data-invalid": invalid }, ref) => {
    const hour = value ? clamp(value.hour, 0, 23) : null;
    const minute = value ? clamp(value.minute, 0, 59) : 0;
    const period = hour !== null && hour >= 12 ? "PM" : "AM";
    const hour12 = hour === null ? null : hour % 12 === 0 ? 12 : hour % 12;

    // Sends a new 24-hour value built from the picked parts
    const emit = (next: { hour?: number; minute?: number }) =>
      onChange?.({ hour: next.hour ?? hour ?? 0, minute: next.minute ?? minute });

    // Converts the 12-hour pick (+ AM/PM) to the 24-hour clock
    const to24 = (h12: number, p: "AM" | "PM") => (h12 % 12) + (p === "PM" ? 12 : 0);

    const triggerClass = "h-9 gap-1 px-2 tabular-nums";

    return (
      <div ref={ref} role="group" aria-label="Time" className={cn("flex items-center gap-1", className)}>
        {hourCycle === 12 ? (
          <Select
            value={hour12 === null ? undefined : String(hour12)}
            onValueChange={(v) => emit({ hour: to24(Number(v), period) })}
            disabled={disabled}
          >
            <SelectTrigger id={id} aria-label="Hour" aria-invalid={invalid} className={cn(triggerClass, "w-16")}>
              <SelectValue placeholder="--" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              {HOURS_12.map((h) => (
                <SelectItem key={h} value={String(h)}>{pad(h)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Select
            value={hour === null ? undefined : String(hour)}
            onValueChange={(v) => emit({ hour: Number(v) })}
            disabled={disabled}
          >
            <SelectTrigger id={id} aria-label="Hour" aria-invalid={invalid} className={cn(triggerClass, "w-16")}>
              <SelectValue placeholder="--" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              {HOURS_24.map((h) => (
                <SelectItem key={h} value={String(h)}>{pad(h)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {granularity === "minute" && (
          <>
            <span aria-hidden className="text-muted-foreground">:</span>
            <Select value={value ? String(minute) : undefined} onValueChange={(v) => emit({ minute: Number(v) })} disabled={disabled}>
              <SelectTrigger aria-label="Minute" aria-invalid={invalid} className={cn(triggerClass, "w-16")}>
                <SelectValue placeholder="--" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {MINUTES.map((m) => (
                  <SelectItem key={m} value={String(m)}>{pad(m)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}

        {hourCycle === 12 && (
          <Select
            value={hour === null ? undefined : period}
            onValueChange={(p) => emit({ hour: to24(hour12 ?? 12, p as "AM" | "PM") })}
            disabled={disabled}
          >
            <SelectTrigger aria-label="AM or PM" aria-invalid={invalid} className={cn(triggerClass, "w-[4.5rem]")}>
              <SelectValue placeholder="--" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AM">AM</SelectItem>
              <SelectItem value="PM">PM</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
    );
  }
);

TimeInput.displayName = "TimeInput";

export { TimeInput };