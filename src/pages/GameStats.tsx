import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  statsApi,
  type GameStatsResponse,
  type GameStatsGranularity,
  type GamePlayEventRecord,
  type GameStatsByType,
} from '@/lib/statsApi';
import {
  Activity,
  BarChart3,
  Calendar,
  Gamepad2,
  Loader2,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';

const RANGE_PRESETS = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 90 days', days: 90 },
];

const GRANULARITY_OPTIONS: { value: GameStatsGranularity; label: string }[] = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
];

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString();
  } catch (_err) {
    return value;
  }
}

function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return '0';
  return new Intl.NumberFormat('en-US').format(value);
}

function maxCount(rows: { count: number }[]): number {
  return rows.reduce((acc, row) => (row.count > acc ? row.count : acc), 0);
}

function getTopTypeLabel(byType: GameStatsByType[]): string {
  if (!byType.length) return '—';
  return byType[0].gameType || '—';
}

function getTopTypeCount(byType: GameStatsByType[]): number {
  if (!byType.length) return 0;
  return byType[0].count;
}

export const GameStats: React.FC = () => {
  const [days, setDays] = useState<number>(30);
  const [granularity, setGranularity] = useState<GameStatsGranularity>('day');
  const [gameTypeFilter, setGameTypeFilter] = useState<string>('');
  const [gameKeyFilter, setGameKeyFilter] = useState<string>('');
  const [userIdFilter, setUserIdFilter] = useState<string>('');
  const [limit, setLimit] = useState<number>(20);

  const [stats, setStats] = useState<GameStatsResponse | null>(null);
  const [events, setEvents] = useState<GamePlayEventRecord[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setIsLoadingStats(true);
      setError(null);
      const data = await statsApi.getGameStats({
        days,
        granularity,
        gameType: gameTypeFilter || undefined,
        gameKey: gameKeyFilter || undefined,
        userId: userIdFilter || undefined,
        limit,
      });
      setStats(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load statistics';
      setError(message);
    } finally {
      setIsLoadingStats(false);
    }
  }, [days, granularity, gameTypeFilter, gameKeyFilter, userIdFilter, limit]);

  const fetchHistory = useCallback(async () => {
    try {
      setIsLoadingHistory(true);
      const data = await statsApi.getGamePlayHistory({
        limit: 50,
        gameType: gameTypeFilter || undefined,
        gameKey: gameKeyFilter || undefined,
        userId: userIdFilter || undefined,
      });
      setEvents(data.data);
    } catch (err) {
      // history is secondary; show inline but keep stats visible
      console.warn('Failed to load play history', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [gameTypeFilter, gameKeyFilter, userIdFilter]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const timeseriesMax = useMemo(
    () => (stats ? maxCount(stats.timeseries) : 0),
    [stats],
  );

  const handleResetFilters = () => {
    setGameTypeFilter('');
    setGameKeyFilter('');
    setUserIdFilter('');
    setDays(30);
    setGranularity('day');
    setLimit(20);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-primary" />
            Game Statistics
          </h1>
          <p className="text-muted-foreground">
            How many times each game is opened by users.
          </p>
        </div>
        <div className="flex gap-2">
          {RANGE_PRESETS.map((preset) => (
            <Button
              key={preset.days}
              variant={days === preset.days ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDays(preset.days)}
            >
              {preset.label}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={fetchStats}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
          <CardDescription>
            Narrow down the time range or scope by game / user.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor="days">Days</Label>
              <Input
                id="days"
                type="number"
                min={1}
                max={365}
                value={days}
                onChange={(e) => setDays(parseInt(e.target.value, 10) || 1)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="granularity">Granularity</Label>
              <Select
                id="granularity"
                value={granularity}
                onChange={(e) =>
                  setGranularity(e.target.value as GameStatsGranularity)
                }
              >
                {GRANULARITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gameType">Game type</Label>
              <Input
                id="gameType"
                placeholder="e.g. word_builder"
                value={gameTypeFilter}
                onChange={(e) => setGameTypeFilter(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gameKey">Game key</Label>
              <Input
                id="gameKey"
                placeholder="dynamic id or slug"
                value={gameKeyFilter}
                onChange={(e) => setGameKeyFilter(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                placeholder="Mongo ObjectId"
                value={userIdFilter}
                onChange={(e) => setUserIdFilter(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={handleResetFilters}>
              Reset filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6 text-destructive">{error}</CardContent>
        </Card>
      )}

      {isLoadingStats && !stats ? (
        <Card>
          <CardContent className="flex items-center gap-2 py-12 justify-center text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading statistics…
          </CardContent>
        </Card>
      ) : (
        stats && (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total plays
                  </CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatNumber(stats.overview.totalPlays)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Across {formatNumber(stats.overview.uniqueGames)} games
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Unique players
                  </CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatNumber(stats.overview.uniqueUsers)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatNumber(stats.overview.guestPlays)} guest plays
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Top game type
                  </CardTitle>
                  <Gamepad2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {getTopTypeLabel(stats.byType)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatNumber(getTopTypeCount(stats.byType))} plays
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Range
                  </CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-sm font-medium">
                    {formatDate(stats.range.from)} → {formatDate(stats.range.to)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats.range.days} day(s) • {stats.range.granularity}
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Plays over time
                </CardTitle>
                <CardDescription>
                  Total opens per {stats.range.granularity}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.timeseries.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No data for this range yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {stats.timeseries.map((point) => {
                      const ratio = timeseriesMax
                        ? Math.round((point.count / timeseriesMax) * 100)
                        : 0;
                      return (
                        <div
                          key={point.key}
                          className="flex items-center gap-3 text-sm"
                        >
                          <div className="w-32 text-muted-foreground">
                            {point.label}
                          </div>
                          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${ratio}%` }}
                            />
                          </div>
                          <div className="w-16 text-right font-medium">
                            {formatNumber(point.count)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Plays by game type</CardTitle>
                  <CardDescription>
                    Sum of game-open events grouped by type
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {stats.byType.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No data yet.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Plays</TableHead>
                          <TableHead className="text-right">
                            Unique users
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.byType.map((row) => (
                          <TableRow key={row.gameType}>
                            <TableCell>
                              <Badge variant="secondary">{row.gameType}</Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatNumber(row.count)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatNumber(row.uniqueUsers)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Plays by difficulty</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.byDifficulty.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No data yet.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Difficulty</TableHead>
                          <TableHead className="text-right">Plays</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.byDifficulty.map((row) => (
                          <TableRow
                            key={row.difficulty ?? 'unspecified'}
                          >
                            <TableCell>
                              <Badge variant="outline">
                                {row.difficulty ?? 'unspecified'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatNumber(row.count)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Top games</CardTitle>
                <CardDescription>
                  {stats.topGames.length} of {stats.overview.uniqueGames} games
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.topGames.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No plays recorded for this range.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Game</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Difficulty</TableHead>
                        <TableHead className="text-right">Plays</TableHead>
                        <TableHead className="text-right">
                          Unique users
                        </TableHead>
                        <TableHead>Last played</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats.topGames.map((row) => (
                        <TableRow key={row.gameKey}>
                          <TableCell>
                            <div className="font-medium">{row.gameName}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.gameKey}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{row.gameType}</Badge>
                          </TableCell>
                          <TableCell>
                            {row.gameType ? '—' : row.gameKey}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatNumber(row.count)}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatNumber(row.uniqueUsers)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {formatDate(row.lastPlayedAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent play events</CardTitle>
                <CardDescription>
                  Latest {events.length} game-open events (filters apply)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingHistory ? (
                  <p className="text-muted-foreground text-sm">Loading…</p>
                ) : events.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No events yet.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>When</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Game</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Source</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {events.map((event) => (
                        <TableRow key={event.id}>
                          <TableCell className="text-xs">
                            {formatDate(event.playedAt)}
                          </TableCell>
                          <TableCell>
                            {event.user ? (
                              <div>
                                <div className="text-sm">
                                  {event.user.name || '—'}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {event.user.email || event.user.id}
                                </div>
                              </div>
                            ) : (
                              <Badge variant="outline">
                                {event.isGuest ? 'Guest' : 'Anonymous'}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{event.gameName}</div>
                            <div className="text-xs text-muted-foreground">
                              {event.gameKey}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {event.gameType}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {event.source}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )
      )}
    </div>
  );
};

export default GameStats;
