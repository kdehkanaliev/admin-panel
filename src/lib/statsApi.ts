import { API_BASE_URL } from './api';

const STATS_BASE_URL = `${API_BASE_URL}/admin/stats`;

export interface GameStatsRange {
  from: string;
  to: string;
  days: number;
  granularity: 'day' | 'week' | 'month';
}

export interface GameStatsFilters {
  gameType: string | null;
  gameKey: string | null;
  userId: string | null;
}

export interface GameStatsOverview {
  totalPlays: number;
  guestPlays: number;
  uniqueUsers: number;
  uniqueGames: number;
}

export interface GameStatsByType {
  gameType: string;
  count: number;
  uniqueUsers: number;
}

export interface GameStatsByDifficulty {
  difficulty: string | null;
  count: number;
}

export interface GameStatsTopGame {
  gameKey: string;
  gameName: string;
  gameType: string;
  count: number;
  uniqueUsers: number;
  lastPlayedAt: string | null;
}

export interface GameStatsTimeseriesPoint {
  key: string;
  label: string;
  count: number;
}

export interface GameStatsResponse {
  range: GameStatsRange;
  filters: GameStatsFilters;
  overview: GameStatsOverview;
  byType: GameStatsByType[];
  byDifficulty: GameStatsByDifficulty[];
  topGames: GameStatsTopGame[];
  timeseries: GameStatsTimeseriesPoint[];
}

export interface GamePlayEventRecord {
  id: string;
  user: {
    id: string | null;
    name: string | null;
    email: string | null;
  } | null;
  gameKey: string;
  gameName: string;
  gameType: string;
  difficulty: string | null;
  level: number | null;
  source: string;
  isGuest: boolean;
  playedAt: string;
}

export interface GamePlayHistoryResponse {
  count: number;
  total: number;
  data: GamePlayEventRecord[];
}

export type GameStatsGranularity = 'day' | 'week' | 'month';

export interface GameStatsQuery {
  days?: number;
  from?: string;
  to?: string;
  granularity?: GameStatsGranularity;
  gameType?: string;
  gameKey?: string;
  userId?: string;
  limit?: number;
}

export interface GamePlayHistoryQuery {
  limit?: number;
  skip?: number;
  gameType?: string;
  gameKey?: string;
  userId?: string;
  from?: string;
  to?: string;
}

function getAuthHeader(): HeadersInit {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok || data?.success === false) {
    const err = new Error(
      data?.error?.message || `Request failed with status ${response.status}`,
    );
    (err as Error & { code?: string; details?: unknown }).code =
      data?.error?.code;
    (err as Error & { code?: string; details?: unknown }).details =
      data?.error?.details;
    throw err;
  }

  return data.data as T;
}

function buildQuery(params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    sp.append(key, String(value));
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const statsApi = {
  getGameStats: async (query: GameStatsQuery = {}): Promise<GameStatsResponse> => {
    const qs = buildQuery({
      days: query.days,
      from: query.from,
      to: query.to,
      granularity: query.granularity,
      gameType: query.gameType,
      gameKey: query.gameKey,
      userId: query.userId,
      limit: query.limit,
    });
    const response = await fetch(`${STATS_BASE_URL}/games${qs}`, {
      headers: getAuthHeader(),
    });
    return handleResponse<GameStatsResponse>(response);
  },

  getGamePlayHistory: async (
    query: GamePlayHistoryQuery = {},
  ): Promise<GamePlayHistoryResponse> => {
    const qs = buildQuery({
      limit: query.limit,
      skip: query.skip,
      gameType: query.gameType,
      gameKey: query.gameKey,
      userId: query.userId,
      from: query.from,
      to: query.to,
    });
    const response = await fetch(`${STATS_BASE_URL}/games/history${qs}`, {
      headers: getAuthHeader(),
    });
    return handleResponse<GamePlayHistoryResponse>(response);
  },
};

export { STATS_BASE_URL };
