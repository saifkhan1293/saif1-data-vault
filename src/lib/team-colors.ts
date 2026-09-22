/**
 * Static presentation config, not backend data (team colour was
 * deliberately excluded from the API schema -- advisor ruling). Never
 * present this as though it came from the API.
 *
 * Team lineups change between seasons; this map is 2024-2026-era only and
 * not season-aware, since the API does not expose which season a team name
 * belongs to in a way this map could branch on cheaply. A team name it
 * doesn't recognise (an older season, a rebrand) falls back to a neutral
 * grey rather than guessing a colour.
 */
const TEAM_COLORS: Record<string, string> = {
  "Red Bull Racing": "#3671C6",
  Ferrari: "#DC0000",
  Mercedes: "#27F4D2",
  McLaren: "#FF8000",
  "Aston Martin": "#229971",
  Alpine: "#00A1E8",
  Williams: "#64C4FF",
  RB: "#6692FF",
  "Kick Sauber": "#52C41A",
  Haas: "#B6BABD",
};

const FALLBACK_COLOR = "#7D7F86";

export function getTeamColor(team: string): string {
  return TEAM_COLORS[team] ?? FALLBACK_COLOR;
}
