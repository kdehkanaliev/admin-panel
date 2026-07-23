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
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { api } from '@/lib/api';
import { BarChart3, Calendar, Loader2, RefreshCw, TrendingUp } from 'lucide-react';

interface DailyStat {
  identifier: string;
  date: string;
  count: number;
}

interface TotalStat {
  id: string;
  name: string;
  identifier: string;
  opens: number;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

function getToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export const GameTypeDailyStats: React.FC = () => {
  const [from, setFrom] = useState(getDaysAgo(30));
  const [to, setTo] = useState(getToday());
  const [identifierFilter, setIdentifierFilter] = useState('');

  const [dailyStats, setDailyStats] = useState<DailyStat[]>([]);
  const [totalStats, setTotalStats] = useState<TotalStat[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [daily, totals] = await Promise.all([
        api.gameTypes.getDailyStatistics({
          from,
          to,
          identifier: identifierFilter || undefined,
        }),
        api.gameTypes.getStatistics(),
      ]);

      setDailyStats(daily);
      setTotalStats(totals);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load statistics';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [from, to, identifierFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, DailyStat[]>();
    dailyStats.forEach((stat) => {
      const existing = map.get(stat.date) || [];
      existing.push(stat);
      map.set(stat.date, existing);
    });
    return Array.from(map.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [dailyStats]);

  const totalOpensAll = useMemo(
    () => totalStats.reduce((sum, s) => sum + s.opens, 0),
    [totalStats],
  );

  const handlePreset = (days: number) => {
    setFrom(getDaysAgo(days));
    setTo(getToday());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-primary" />
            Game Type Statistics
          </h1>
          <p className="text-muted-foreground">
            Total opens and daily breakdown for each game type.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handlePreset(7)}>
            Last 7 days
          </Button>
          <Button variant="outline" size="sm" onClick={() => handlePreset(30)}>
            Last 30 days
          </Button>
          <Button variant="outline" size="sm" onClick={() => handlePreset(90)}>
            Last 90 days
          </Button>
          <Button variant="ghost" size="sm" onClick={fetchData}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6 text-destructive">{error}</CardContent>
        </Card>
      )}

      {isLoading && !dailyStats.length ? (
        <Card>
          <CardContent className="flex items-center gap-2 py-12 justify-center text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading statistics...
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total opens (all time)
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatNumber(totalOpensAll)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {totalStats.length} game type(s)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Top game type
                </CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {totalStats.length > 0 ? totalStats[0].name : '-'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {totalStats.length > 0
                    ? `${formatNumber(totalStats[0].opens)} opens`
                    : 'No data'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Date range</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-sm font-medium">
                  {from} to {to}
                </div>
                <p className="text-xs text-muted-foreground">
                  {groupedByDate.length} day(s) with data
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Total opens by game type
              </CardTitle>
              <CardDescription>All-time open count per game type</CardDescription>
            </CardHeader>
            <CardContent>
              {totalStats.length === 0 ? (
                <p className="text-muted-foreground text-sm">No data yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Game Type</TableHead>
                      <TableHead>Identifier</TableHead>
                      <TableHead className="text-right">Total Opens</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {totalStats.map((stat) => (
                      <TableRow key={stat.identifier}>
                        <TableCell className="font-medium">{stat.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{stat.identifier}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {formatNumber(stat.opens)}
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
              <CardTitle className="text-lg">Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="from">From</Label>
                  <Input
                    id="from"
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="to">To</Label>
                  <Input
                    id="to"
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="identifier">Game type</Label>
                  <Input
                    id="identifier"
                    placeholder="e.g. car_game"
                    value={identifierFilter}
                    onChange={(e) => setIdentifierFilter(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Daily breakdown</CardTitle>
              <CardDescription>
                Opens per day per game type (filtered range)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {groupedByDate.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No daily data for this range.
                </p>
              ) : (
                <div className="space-y-6">
                  {groupedByDate.map(([date, entries]) => {
                    const dayTotal = entries.reduce((s, e) => s + e.count, 0);
                    return (
                      <div key={date}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-sm">{date}</h3>
                          <Badge variant="outline">
                            {formatNumber(dayTotal)} total
                          </Badge>
                        </div>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Game Type</TableHead>
                              <TableHead className="text-right">Opens</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {entries
                              .sort((a, b) => b.count - a.count)
                              .map((entry) => (
                                <TableRow key={entry.identifier}>
                                  <TableCell>
                                    <Badge variant="secondary">
                                      {entry.identifier}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-right font-medium">
                                    {formatNumber(entry.count)}
                                  </TableCell>
                                </TableRow>
                              ))}
                          </TableBody>
                        </Table>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default GameTypeDailyStats;
