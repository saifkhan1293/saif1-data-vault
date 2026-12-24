import { describe, expect, it } from "vitest";
import saoPaulo from "@/fixtures/session-conditions-2026-saopaulo-r.json";
import { tyreContradiction, weatherMeaning } from "@/lib/weather-spec";
import type { CompareConditionsKind, SessionConditions, SessionWeather } from "@/lib/types";

// A real capture of GET /sessions/2026/20/R (weather and conditions only). Variations below
// are synthetic copies changed in one field.
const weather = saoPaulo.weather as unknown as SessionWeather;
const conditions = saoPaulo.conditions as unknown as SessionConditions;

describe("the Sao Paulo case", () => {
  it("the stored verdict stays dry while the track reads mixed: two questions, two answers", () => {
    // The race every driver started on intermediates, where the feed honestly recorded no rain
    // because the downpour began after the flag. The stored verdict answers "was rain recorded";
    // track_state answers "was the track wet". The panel shows the second and explains the first.
    expect(weather.classification).toBe("dry");
    expect(conditions.track_state).toBe("mixed");
  });

  it("the line under the badge is short, leads with the share, and keeps the rain-flag fact", () => {
    const line = tyreContradiction(conditions);
    // The share is the evidence for a Mixed badge; a stint count alone is only an assertion.
    expect(line).toContain("36% of laps");
    // It must still account for the gap a reader can see: Mixed badge, no rain on the record.
    expect(line).toContain("no sustained rain recorded");
    // Short: this sits under a one-word badge as context, not as an argument.
    expect(line!.length).toBeLessThan(70);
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
    const { wet_tyre_lap_share: _omitted, ...noShare } = conditions;
    const line = tyreContradiction({ ...noShare, wet_tyre_stints: 1, wet_tyre_drivers: ["ALB"] });
    expect(line).toContain("1 stint by 1 driver");
  });

  it("omits the lap share rather than printing a zero or a guess when the server sends none", () => {
    // An older API sends no share at all, so the absent case is the key omitted, not set to
    // undefined: exactOptionalPropertyTypes makes that distinction real, and the older API is
    // exactly the case this has to survive.
    const { wet_tyre_lap_share: _omitted, ...withoutShare } = conditions;
    expect(tyreContradiction(withoutShare)).not.toMatch(/% of laps/);
    for (const share of [null, 0]) {
      const line = tyreContradiction({ ...conditions, wet_tyre_lap_share: share });
      expect(line).not.toMatch(/% of laps/);
      // Falls back to the counts rather than dropping the evidence entirely.
      expect(line).toContain("41 stints");
      expect(line).toContain("no sustained rain recorded");
    }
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

describe("the wet threshold explains mixed versus wet, and nothing else", () => {
  const mixed = (share: number): SessionWeather => ({
    ...weather,
    classification: "mixed",
    rain: { race_window_coverage: share },
  });
  it("mixed, threshold present, figures differ: coverage plus the comparison", () => {
    expect(weatherMeaning(mixed(0.11), 0.5)).toContain(
      "The rain flag covered 11% of the race, below the 50% that would make it wet.",
    );
    expect(weatherMeaning(mixed(0.11), 0.4)).toContain("below the 40%");
  });
  it("a null or missing threshold says nothing: there is no default", () => {
    for (const t of [null, undefined]) {
      expect(weatherMeaning(mixed(0.11), t)).toContain("covered 11% of the race.");
      expect(weatherMeaning(mixed(0.11), t)).not.toMatch(/below|50%|would make/);
    }
  });
  it("equal printed figures drop the comparison, whatever the unrounded value was", () => {
    for (const share of [0.5, 0.4996, 0.495]) {
      const line = weatherMeaning(mixed(share), 0.5);
      expect(line, String(share)).toContain("covered 50% of the race.");
      expect(line, String(share)).not.toMatch(/below/);
    }
    // never a printed figure at or above the threshold called "below" it
    expect(weatherMeaning(mixed(0.6), 0.5)).not.toMatch(/below/);
  });
  it("wet gets coverage alone", () => {
    const wet: SessionWeather = { ...weather, classification: "wet", rain: { race_window_coverage: 0.504 } };
    expect(weatherMeaning(wet, 0.5)).toContain("covered 50% of the race.");
    expect(weatherMeaning(wet, 0.5)).not.toMatch(/below|would make/);
  });
  it("never appears in a dry explanation, whatever the payload carries", () => {
    for (const share of [0, 0.2]) {
      const dry: SessionWeather = { ...weather, rain: { race_window_coverage: share } };
      expect(weatherMeaning(dry, 0.5)).not.toMatch(/below|50%|would make|covered/);
    }
    expect(weatherMeaning(weather, 0.5)).toBe(weatherMeaning(weather));
  });
});
