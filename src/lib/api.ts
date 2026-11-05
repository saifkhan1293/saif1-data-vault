import type {
  ApiErrorBody,
  ClassificationResponse,
  CompareResponse,
  IngestStatus,
  HealthResponse,
  SeasonSessionsResponse,
  SeasonStandingsResponse,
  SeasonsResponse,
  SessionFile,
  SessionType,
  TrackMapPayload,
} from "./types";

const BASE_URL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  status: number;
  detail: ApiErrorBody["detail"];
  constructor(status: number, detail: ApiErrorBody["detail"]) {
    super(typeof detail === "string" ? detail : "Request failed");
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

/**
 * 404 here means "ingestion has never run" (docs/api_contract.md): a plain
 * infra fact, not the no_data envelope other 404s use. Callers treat it as
 * "no status to show" rather than an error.
 */
export async function getIngestStatus(): Promise<IngestStatus | null> {
  if (!BASE_URL) return null;
  const response = await fetch(`${BASE_URL}/ingest-status`);
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError(response.status, `HTTP ${response.status}`);
  return response.json() as Promise<IngestStatus>;
}

async function getJson<T>(path: string): Promise<T> {
  if (!BASE_URL) {
    throw new Error(
      "VITE_API_URL is not set. Copy .env.example to .env and point it at the SAIF1 API.",
    );
  }
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) {
    let detail: ApiErrorBody["detail"] = `HTTP ${response.status}`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      detail = body.detail;
    } catch {
      // Body wasn't JSON; keep the HTTP-status fallback.
    }
    throw new ApiError(response.status, detail);
  }
  return response.json() as Promise<T>;
}

export const api = {
  getHealth: () => getJson<HealthResponse>("/health"),
  getSeasons: () => getJson<SeasonsResponse>("/seasons"),
  getSeasonSessions: (year: number) => getJson<SeasonSessionsResponse>(`/seasons/${year}/sessions`),
  getSeasonStandings: (year: number) =>
    getJson<SeasonStandingsResponse>(`/seasons/${year}/standings`),
  getSession: (year: number, roundNumber: number, sessionType: SessionType) =>
    getJson<SessionFile>(`/sessions/${year}/${roundNumber}/${sessionType}`),
  /**
   * Two or three drivers, in this order. Sends driver_a, driver_b and (only if
   * given) driver_c and NOTHING ELSE: the endpoint 422s on any other query
   * parameter, so no cache-busters or analytics params may ever be added here.
   */
  getCompare: (
    year: number,
    roundNumber: number,
    sessionType: SessionType,
    drivers: readonly string[],
  ) => {
    const params = drivers
      .slice(0, 3)
      .map((code, i) => `driver_${"abc"[i]}=${encodeURIComponent(code)}`)
      .join("&");
    return getJson<CompareResponse>(
      `/sessions/${year}/${roundNumber}/${sessionType}/compare?${params}`,
    );
  },
  getTrackMap: (
    year: number,
    roundNumber: number,
    sessionType: SessionType,
    drivers: readonly string[],
  ) => {
    // Same rule as getCompare: only driver_a/b/c, nothing else may be added.
    const params = drivers
      .slice(0, 3)
      .map((code, i) => `driver_${"abc"[i]}=${encodeURIComponent(code)}`)
      .join("&");
    return getJson<TrackMapPayload>(
      `/sessions/${year}/${roundNumber}/${sessionType}/track-map?${params}`,
    );
  },
  getIngestStatus,
  getClassification: (year: number, roundNumber: number, sessionType: SessionType) =>
    getJson<ClassificationResponse>(
      `/sessions/${year}/${roundNumber}/${sessionType}/classification`,
    ),
};
