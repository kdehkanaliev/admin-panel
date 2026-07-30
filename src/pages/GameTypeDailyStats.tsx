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

interface TotalStat {
  id: string;
  name: string;
  identifier: string;
  opens: number;
}

interface DailyEntry {
  identifier: string;
  date: string;
  count: number;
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

function getWeekStart(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

function getMonthStart(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}

type DatePreset = 'today' | 'this_week' | 'this_month' | 'last_7' | 'last_30' | 'custom';

const PRESETS: { label: string; value: DatePreset }[] = [
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'this_week' },
  { label: 'This Month', value: 'this_month' },
  { label: 'Last 7 days', value: 'last_7' },
  { label: 'Last 30 days', value: 'last_30' },
];

export const GameTypeDailyStats: React.FC = () => {
  const [totalStats, setTotalStats] = useState<TotalStat[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyEntry[]>([]);
  const [from, setFrom] = useState(getDaysAgo(30));
  const [to, setTo] = useState(getToday());
  const [activePreset, setActivePreset] = useState<DatePreset>('last_30');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [totals, daily] = await Promise.all([
        api.gameTypes.getStatistics(),
        api.gameTypes.getDailyStatistics({ from, to }),
      ]);

      setTotalStats(totals);
      setDailyStats(daily);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load statistics';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [from, to]);

  const handlePresetClick = useCallback((preset: DatePreset) => {
    setActivePreset(preset);
    switch (preset) {
      case 'today':
        setFrom(getToday());
        setTo(getToday());
        break;
      case 'this_week':
        setFrom(getWeekStart());
        setTo(getToday());
        break;
      case 'this_month':
        setFrom(getMonthStart());
        setTo(getToday());
        break;
      case 'last_7':
        setFrom(getDaysAgo(7));
        setTo(getToday());
        break;
      case 'last_30':
        setFrom(getDaysAgo(30));
        setTo(getToday());
        break;
      default:
        break;
    }
  }, []);

  const handleFromChange = useCallback((value: string) => {
    setFrom(value);
    setActivePreset('custom');
  }, []);

  const handleToChange = useCallback((value: string) => {
    setTo(value);
    setActivePreset('custom');
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalOpensAll = useMemo(
    () => totalStats.reduce((sum, s) => sum + s.opens, 0),
    [totalStats],
  );

  const filteredStats = useMemo(() => {
    const map = new Map<string, number>();
    dailyStats.forEach((entry) => {
      map.set(entry.identifier, (map.get(entry.identifier) || 0) + entry.count);
    });
    return totalStats
      .map((stat) => ({
        ...stat,
        filteredOpens: map.get(stat.identifier) || 0,
      }))
      .sort((a, b) => b.filteredOpens - a.filteredOpens);
  }, [totalStats, dailyStats]);

  const filteredTotal = useMemo(
    () => filteredStats.reduce((sum, s) => sum + s.filteredOpens, 0),
    [filteredStats],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-primary" />
            Game Type Statistics
          </h1>
          <p className="text-muted-foreground">
            Total opens for each game type.
          </p>
        </div>
        <div className="flex gap-2">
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

      {isLoading && !totalStats.length ? (
        <Card>
          <CardContent className="flex items-center gap-2 py-12 justify-center text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading statistics...
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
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
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" />
                    Opens by game type
                  </CardTitle>
                  <CardDescription>
                    Filter by date range — shows opens in the selected period
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  {PRESETS.map((preset) => (
                    <Button
                      key={preset.value}
                      variant={activePreset === preset.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handlePresetClick(preset.value)}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
                <div className="flex items-end gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="from" className="text-xs">From</Label>
                    <Input
                      id="from"
                      type="date"
                      value={from}
                      onChange={(e) => handleFromChange(e.target.value)}
                      className="w-[160px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="to" className="text-xs">To</Label>
                    <Input
                      id="to"
                      type="date"
                      value={to}
                      onChange={(e) => handleToChange(e.target.value)}
                      className="w-[160px]"
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-3 text-sm text-muted-foreground">
                {from} — {to} &middot; {formatNumber(filteredTotal)} opens
              </div>
              {filteredStats.length === 0 ? (
                <p className="text-muted-foreground text-sm">No data yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Game Type</TableHead>
                      <TableHead>Identifier</TableHead>
                      <TableHead className="text-right">Opens (period)</TableHead>
                      <TableHead className="text-right">Opens (all time)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStats.map((stat) => (
                      <TableRow key={stat.identifier}>
                        <TableCell className="font-medium">{stat.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{stat.identifier}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {formatNumber(stat.filteredOpens)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {formatNumber(stat.opens)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default GameTypeDailyStats;
