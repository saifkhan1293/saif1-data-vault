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
const modules = import.meta.glob("../fixtures/*.json", { eager: true, import: "default" });
const fixtures = Object.entries(modules) as [string, SessionFile][];

// A rendered value must never contain any of these, whatever the input.
const BAD = [/NaN/, /undefined/, /0:00\.000/, /^-/];

function expectClean(text: string, where: string) {
  for (const bad of BAD) expect(text, `${where}: "${text}" matches ${bad}`).not.toMatch(bad);
}

describe("formatters over every real fixture", () => {
  it("found the fixtures", () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(5);
  });

  for (const [file, s] of fixtures) {
    const name = file.split("/").pop() ?? file;
    it(`${name}: no formatted value is NaN, undefined, 0:00.000 or negative`, () => {
      expectClean(formatEventDate(s.session.event_date), "event_date");
      for (const d of s.drivers) {
        expectClean(formatPosition(d.grid_position), `${d.driver} grid`);
        expectClean(formatPosition(d.finish_position), `${d.driver} finish`);
        expectClean(formatLapTime(d.finish_time_s), `${d.driver} finish time`);
      }
      for (const policy of [s.race_pace.representative_race_pace, s.race_pace.green_flag_pace]) {
        for (const p of policy) {
          expectClean(formatLapTime(p.mean_lap_time_s), `${p.driver} mean`);
          expectClean(formatLapTime(p.median_lap_time_s), `${p.driver} median`);
          expectClean(formatLapTime(p.best_lap_time_s), `${p.driver} best`);
        }
      }
      for (const p of s.pit_stops) expectClean(formatPitTime(p.pit_lane_time_s), `${p.driver} pit`);
      for (const c of s.position_changes) {
        expectClean(formatPosition(c.start_position), `${c.driver} start`);
        expectClean(formatPositionsGained(c.positions_gained), `${c.driver} gained`);
      }
      if (s.fastest_lap) expectClean(formatLapTime(s.fastest_lap.lap_time_s), "fastest lap");
    });
  }
});
