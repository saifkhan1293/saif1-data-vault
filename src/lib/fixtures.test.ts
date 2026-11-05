import { describe, expect, it } from "vitest";
import {
  formatEventDate,
  formatLapTime,
  formatPitTime,
  formatPosition,
  formatPositionsGained,
} from "@/lib/format";
import type { SessionFile } from "@/lib/types";

// Every real session fixture (a DNS, a red flag, an unrecognised compound, a sprint).
const modules = import.meta.glob("../fixtures/sample-session*.json", { eager: true, import: "default" });
const real = Object.entries(modules).map(([file, s]) => [
  file.split("/").pop() ?? file,
  s as SessionFile,
]) as [string, SessionFile][];

/**
 * SYNTHETIC, and labelled as such: none of the real fixtures carries a null position or a
 * null positions_gained (contract: a small number of real occurrences, cause undocumented),
 * so the null branches of formatPosition / formatPositionsGained would never run in the
 * sweep. This copy of a real fixture has those fields nulled so the branches are reached.
 * It is test input only and is never shown anywhere. Replace it with a real fixture as soon
 * as one exists.
 */
function withNullPositions(source: SessionFile): SessionFile {
  const s = structuredClone(source);
  if (s.drivers[0]) {
    s.drivers[0].grid_position = null;
    s.drivers[0].finish_position = null;
  }
  if (s.position_changes[0]) {
    s.position_changes[0].start_position = null;
    s.position_changes[0].finish_position = null;
    s.position_changes[0].positions_gained = null;
  }
  return s;
}
const dns = real.find(([n]) => n.includes("britain"))?.[1];
const inputs: [string, SessionFile][] = [
  ...real,
  ...(dns ? ([["SYNTHETIC null-positions copy of the Britain fixture", withNullPositions(dns)]] as [string, SessionFile][]) : []),
];

// A rendered value must never contain any of these, whatever the input.
const BAD = [/NaN/, /undefined/, /0:00\.000/, /^-/];

type Counts = Record<string, { nulls: number; values: number }>;

/** Feeds every formatter every value in a session, recording what each one received. */
function sweep(s: SessionFile): { outputs: [string, string][]; counts: Counts } {
  const counts: Counts = {};
  const outputs: [string, string][] = [];
  const feed = <T extends number | null>(name: string, fn: (v: T) => string, value: T, where: string) => {
    const c = (counts[name] ??= { nulls: 0, values: 0 });
    if (value === null) c.nulls++;
    else c.values++;
    outputs.push([where, fn(value)]);
  };
  outputs.push(["event_date", formatEventDate(s.session.event_date)]);
  for (const d of s.drivers) {
    feed("formatPosition", formatPosition, d.grid_position, `${d.driver} grid`);
    feed("formatPosition", formatPosition, d.finish_position, `${d.driver} finish`);
    feed("formatLapTime", formatLapTime, d.finish_time_s, `${d.driver} finish time`);
  }
  for (const policy of [s.race_pace.representative_race_pace, s.race_pace.green_flag_pace]) {
    for (const p of policy) {
      feed("formatLapTime", formatLapTime, p.mean_lap_time_s, `${p.driver} mean`);
      feed("formatLapTime", formatLapTime, p.median_lap_time_s, `${p.driver} median`);
      feed("formatLapTime", formatLapTime, p.best_lap_time_s, `${p.driver} best`);
    }
  }
  for (const p of s.pit_stops) feed("formatPitTime", formatPitTime, p.pit_lane_time_s, `${p.driver} pit`);
  for (const c of s.position_changes) {
    feed("formatPosition", formatPosition, c.start_position, `${c.driver} start`);
    feed("formatPositionsGained", formatPositionsGained, c.positions_gained, `${c.driver} gained`);
  }
  if (s.fastest_lap) feed("formatLapTime", formatLapTime, s.fastest_lap.lap_time_s, "fastest lap");
  return { outputs, counts };
}

describe("formatters over every fixture", () => {
  it("found the real fixtures", () => {
    expect(real.length).toBeGreaterThanOrEqual(5);
  });

  for (const [name, s] of inputs) {
    it(`${name}: no formatted value is NaN, undefined, 0:00.000 or negative`, () => {
      for (const [where, text] of sweep(s).outputs) {
        for (const bad of BAD) expect(text, `${where}: "${text}" matches ${bad}`).not.toMatch(bad);
      }
    });
  }

  // The sweep is only evidence for a branch it actually reached. A formatter that was never
  // handed a null (or never handed a real value) is a hole, so fail and name it.
  it("every formatter's null branch AND value branch was exercised by the sweep", () => {
    const total: Counts = {};
    for (const [, s] of inputs) {
      for (const [name, c] of Object.entries(sweep(s).counts)) {
        const t = (total[name] ??= { nulls: 0, values: 0 });
        t.nulls += c.nulls;
        t.values += c.values;
      }
    }
    for (const name of ["formatLapTime", "formatPitTime", "formatPosition", "formatPositionsGained"]) {
      expect(total[name]?.nulls ?? 0, `${name} was never handed a null: the sweep needs a fixture with one`).toBeGreaterThan(0);
      expect(total[name]?.values ?? 0, `${name} was never handed a value`).toBeGreaterThan(0);
    }
  });
});
