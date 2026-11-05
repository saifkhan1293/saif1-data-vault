import { describe, expect, it } from "vitest";
import {
  formatEventDate,
  formatLapTime,
  formatMargin,
  formatPitTime,
  formatPosition,
  formatPositionsGained,
} from "@/lib/format";

describe("formatLapTime", () => {
  it("renders null as an em dash, never 0:00.000", () => {
    expect(formatLapTime(null)).toBe("—");
  });
  it("renders minutes and zero-padded seconds", () => {
    expect(formatLapTime(84.976)).toBe("1:24.976");
    expect(formatLapTime(125.5)).toBe("2:05.500");
  });
  it("renders under a minute as SS.sss", () => {
    expect(formatLapTime(59.123)).toBe("59.123");
  });
});

describe("rounding carries through the minute (full-precision means)", () => {
  it("lap time: 119.9996 is 2:00.000, never 1:60.000", () => {
    expect(formatLapTime(119.9996)).toBe("2:00.000");
  });
  it("lap time: 59.9996 is 1:00.000, never 60.000", () => {
    expect(formatLapTime(59.9996)).toBe("1:00.000");
  });
  it("pit time: 119.9996 is 2:00.000, 59.9996 is 1:00.000", () => {
    expect(formatPitTime(119.9996)).toBe("2:00.000");
    expect(formatPitTime(59.9996)).toBe("1:00.000");
  });
  it("leaves ordinary full-precision values alone", () => {
    expect(formatLapTime(76.60172131147543)).toBe("1:16.602");
    expect(formatLapTime(59.9994)).toBe("59.999");
  });
});

describe("formatPitTime", () => {
  it("renders null (retired in the pits) as an em dash", () => {
    expect(formatPitTime(null)).toBe("—");
  });
  it("renders a normal stop in seconds", () => {
    expect(formatPitTime(34.753)).toBe("34.753s");
  });
  it("renders a red-flag stop as m:ss.sss, not a three-digit second count", () => {
    expect(formatPitTime(1805.25)).toBe("30:05.250");
  });
});

describe("formatPosition", () => {
  it("renders null as an em dash, never 0 or blank", () => {
    expect(formatPosition(null)).toBe("—");
  });
  it("renders a position as its number", () => {
    expect(formatPosition(1)).toBe("1");
  });
});

describe("formatPositionsGained", () => {
  it("never shows a loss as a negative number", () => {
    expect(formatPositionsGained(-6)).toBe("6");
  });
  it("renders zero as 0, not an em dash", () => {
    expect(formatPositionsGained(0)).toBe("0");
  });
  it("renders null as an em dash, not 0", () => {
    expect(formatPositionsGained(null)).toBe("—");
  });
  it("renders a gain as its number", () => {
    expect(formatPositionsGained(5)).toBe("5");
  });
});

describe("formatEventDate", () => {
  it("renders an ISO date as DD Mon YYYY", () => {
    expect(formatEventDate("2024-03-02")).toBe("02 Mar 2024");
  });
});

describe("formatMargin", () => {
  it("renders a positive margin to three decimals with a unit", () => {
    expect(formatMargin(0.6376)).toBe("0.638 s");
  });
});
