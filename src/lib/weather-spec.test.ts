import { describe, expect, it } from "vitest";
import saoPaulo from "@/fixtures/session-conditions-2026-saopaulo-r.json";
import { tyreContradiction, weatherMeaning } from "@/lib/weather-spec";
import type { CompareConditionsKind, SessionConditions, SessionWeather } from "@/lib/types";

// A real capture of GET /sessions/2026/20/R (weather and conditions only). Variations below
// are synthetic copies changed in one field.
const weather = saoPaulo.weather as unknown as SessionWeather;
const conditions = saoPaulo.conditions as unknown as SessionConditions;

describe("the Sao Paulo case", () => {
  it("the stored verdict is dry, and the contradiction is said beside it with the server's counts", () => {
    expect(weather.classification).toBe("dry");
    const line = tyreContradiction(conditions);
    expect(line).toContain("41 stints");
    expect(line).toContain("21 drivers");
    expect(line).toMatch(/does not mean the track was dry/);
  });
});

describe("tyreContradiction maps the kind and judges nothing", () => {
  const others: (CompareConditionsKind | null)[] = [null, "track_changed_state", "wet_session", "conditions_unknown"];
  for (const kind of others) {
    it(`says nothing for kind ${String(kind)}, however many wet stints there are`, () => {
      expect(tyreContradiction({ ...conditions, kind })).toBeNull();
    });
  }
  it("says nothing when there is no conditions block (older files, fixtures)", () => {
    expect(tyreContradiction(undefined)).toBeNull();
  });
  it("speaks for that kind even if the counts look small: the decision is Python's", () => {
    const line = tyreContradiction({ ...conditions, wet_tyre_stints: 1, wet_tyre_drivers: ["ALB"] });
    expect(line).toContain("1 stint by 1 driver.");
  });
});

describe("weatherMeaning carries no threshold of its own", () => {
  it("takes the lead-in from the payload", () => {
    expect(weatherMeaning(weather)).toContain("30 minutes");
    expect(weatherMeaning({ ...weather, window: { lead_in_s: 2700 } })).toContain("45 minutes");
    expect(weatherMeaning({ ...weather, window: { lead_in_s: 2700 } })).not.toContain("30 minutes");
    const { window: _dropped, ...noWindow } = weather;
    expect(weatherMeaning(noWindow)).not.toMatch(/\d/);
  });
  it("takes the rain share from the payload and never states 'half'", () => {
    for (const classification of ["mixed", "wet"] as const) {
      const w = { ...weather, classification, rain: { race_window_coverage: 0.37 } };
      expect(weatherMeaning(w)).toContain("37% of the race");
      expect(weatherMeaning(w)).not.toMatch(/half/i);
      expect(weatherMeaning({ ...w, rain: { race_window_coverage: 0 } })).toContain("0% of the race");
    }
  });
  it("says laps differed only for mixed", () => {
    expect(weatherMeaning({ ...weather, classification: "mixed" })).toMatch(/not all run in the same/);
    expect(weatherMeaning({ ...weather, classification: "wet" })).not.toMatch(/not all run in the same/);
  });
  it("unknown or unavailable weather has no meaning to state", () => {
    expect(weatherMeaning({ ...weather, classification: "unknown" })).toBeNull();
    expect(weatherMeaning({ ...weather, available: false })).toBeNull();
  });
  it("no output is ever NaN or undefined", () => {
    for (const classification of ["dry", "mixed", "wet"] as const) {
      const bare: SessionWeather = { available: true, classification };
      expect(weatherMeaning(bare)).not.toMatch(/NaN|undefined/);
    }
  });
});
