"use client";

import { createId } from "@/lib/content";
import {
  scheduleStatus,
  THEME_NAMES,
  THEMES,
  todayInIndia,
  type ScheduledTheme,
  type ScheduleStatus,
  type ThemeName,
} from "@/lib/themes";
import { SelectField, TextField } from "./Fields";

const STATUS_TEXT: Record<ScheduleStatus, string> = {
  live: "Live now",
  upcoming: "Upcoming",
  ended: "Ended",
  incomplete: "Needs dates",
};

/** Dates as people say them: "20 Dec 2026". */
function niceDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** An ISO date moved by some days: addDays("2026-12-20", 6) is "2026-12-26". */
function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Days from one ISO date to another. */
function daysBetween(from: string, to: string): number {
  const ms = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

/** New festivals run a week unless you change it. */
const DEFAULT_DAYS = 7;

/** What the dates mean, in plain words, so nobody books a one-day festival by mistake. */
function whatHappens(entry: ScheduledTheme, status: ScheduleStatus): string {
  if (status === "incomplete") return "";
  const back = niceDate(addDays(entry.end, 1));
  if (status === "ended") return `Finished on ${niceDate(entry.end)}.`;
  if (status === "live") return `On the site now. Back to the everyday look on ${back}.`;
  return `Switches on ${niceDate(entry.start)}, back to the everyday look on ${back}.`;
}

/**
 * The festival schedule: each entry turns a theme on for a date range.
 * Entries are listed soonest first, with a status tag so it's clear which
 * one is live.
 */
export function ThemeScheduleEditor({
  schedule,
  onChange,
}: {
  schedule: ScheduledTheme[];
  onChange: (schedule: ScheduledTheme[]) => void;
}) {
  const today = todayInIndia();
  const festivals = THEME_NAMES.filter((name) => name !== "none");

  const update = (id: string, patch: Partial<ScheduledTheme>) =>
    onChange(schedule.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));

  const add = () =>
    onChange([
      ...schedule,
      { id: createId("schedule"), name: "christmas", message: "", start: today, end: addDays(today, DEFAULT_DAYS - 1) },
    ]);

  const sorted = [...schedule].sort((a, b) => (a.start || "9").localeCompare(b.start || "9"));

  return (
    <div className="a-schedule">
      {sorted.length === 0 && (
        <p className="a-hint">
          Nothing scheduled yet. Add a festival with its dates and the site switches
          to it on the first day and back on the day after it ends.
        </p>
      )}

      {sorted.map((entry) => {
        const status = scheduleStatus(entry, today);
        const badDates = entry.start && entry.end && entry.end < entry.start;
        return (
          <div key={entry.id} className={`a-nested a-schedule-item is-${status}`}>
            <div className="a-nested-head">
              <strong>
                {THEMES[entry.name].label}
                {status !== "incomplete" && (
                  <span className="a-schedule-dates">
                    {niceDate(entry.start)} to {niceDate(entry.end)}
                  </span>
                )}
              </strong>
              <div className="a-row-actions">
                <span className={`a-tag a-tag-${status}`}>{STATUS_TEXT[status]}</span>
                <button
                  type="button"
                  className="a-icon-btn a-danger"
                  title="Remove from schedule"
                  onClick={() => onChange(schedule.filter((e) => e.id !== entry.id))}
                >
                  ✕
                </button>
              </div>
            </div>

            <SelectField
              label="Festival"
              value={entry.name}
              options={festivals.map((name) => ({ value: name, label: THEMES[name].label }))}
              onChange={(name: ThemeName) => update(entry.id, { name })}
            />
            <div className="a-date-row">
              <label className="a-field">
                <span className="a-label">Starts</span>
                <input
                  className="a-input"
                  type="date"
                  value={entry.start}
                  onChange={(event) => {
                    // Moving the start keeps the festival the same length.
                    const start = event.target.value;
                    const valid = /^\d{4}-\d{2}-\d{2}$/;
                    const length =
                      valid.test(entry.start) && valid.test(entry.end) ? Math.max(daysBetween(entry.start, entry.end), 0) : DEFAULT_DAYS - 1;
                    update(entry.id, valid.test(start) ? { start, end: addDays(start, length) } : { start });
                  }}
                />
              </label>
              <label className="a-field">
                <span className="a-label">Ends (last day)</span>
                <input
                  className="a-input"
                  type="date"
                  value={entry.end}
                  min={entry.start || undefined}
                  onChange={(event) => update(entry.id, { end: event.target.value })}
                />
              </label>
            </div>
            {badDates ? (
              <p className="a-error">The end date is before the start date.</p>
            ) : (
              <p className="a-hint">
                {whatHappens(entry, status)}
                {entry.start && entry.start === entry.end && status !== "ended" && (
                  <> Just this one day: pick a later end date to keep it on longer.</>
                )}
              </p>
            )}
            <TextField
              label="Banner message (optional)"
              value={entry.message}
              placeholder={THEMES[entry.name].defaultMessage}
              onChange={(message) => update(entry.id, { message })}
            />
          </div>
        );
      })}

      <button type="button" className="a-btn a-btn-quiet a-btn-sm" onClick={add}>
        + Schedule a festival
      </button>
    </div>
  );
}
