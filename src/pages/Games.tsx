import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '@/lib/api';
import type { Game } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Filter, ArrowLeft } from 'lucide-react';

const GAME_TYPES = [
  { value: 'match_card', label: 'Match Card' },
  { value: 'odd_one_out', label: 'Odd One Out' },
  { value: 'write_letter', label: 'Write the Letter' },
  { value: 'word_builder', label: 'Word Builder' },
  { value: 'shadow_match', label: 'Shadow Match' },
  { value: 'color_match', label: 'Color Match' },
  { value: 'sort_it', label: 'Sort It' },
  { value: 'look_and_find', label: 'Look & find' },
  { value: 'matching_pairs', label: 'Matching Pairs' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export const Games: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [games, setGames] = useState<Game[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    type: searchParams.get('type') || '',
    difficulty: '',
  });

  useEffect(() => {
    loadGames();
  }, [filters]);

  const loadGames = async () => {
    try {
      setIsLoading(true);
      setError('');
      const params: any = {};
      if (filters.type) params.type = filters.type;
      if (filters.difficulty) params.difficulty = filters.difficulty;

      const data = await api.games.getAll(params);
      setGames(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load games');
      }
    } finally {
      setIsLoading(false);
    }
  };


  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this game?')) return;

    try {
      await api.games.delete(id);
      loadGames();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to delete game');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Loading games...</p>
      </div>
    );
  }

  const currentGameType = GAME_TYPES.find(t => t.value === filters.type);

  return (
    <div className="space-y-6">
      {filters.type && (
        <Button
          variant="ghost"
          onClick={() => navigate('/games/types')}
          className="mb-2"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Game Types
        </Button>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            {currentGameType ? `${currentGameType.label} Games` : 'Games'}
          </h1>
          <p className="text-muted-foreground">
            {currentGameType
              ? `Manage ${currentGameType.label} game content`
              : 'Manage game content across all types'
            }
          </p>
        </div>
        <Button onClick={() => navigate(`/games/create${filters.type ? `?type=${filters.type}` : ''}`)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Game
        </Button>
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="filter-type">Game Type</Label>
              <Select
                id="filter-type"
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              >
                <option value="">All Types</option>
                {GAME_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="filter-difficulty">Difficulty</Label>
              <Select
                id="filter-difficulty"
                value={filters.difficulty}
                onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}
              >
                <option value="">All Difficulties</option>
                {DIFFICULTIES.map((diff) => (
                  <option key={diff.value} value={diff.value}>
                    {diff.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card> */}

      <Card>
        <CardHeader>
          <CardTitle>All "{currentGameType ? currentGameType.label : ''}" Games</CardTitle>
          <CardDescription>
            {games.length} game{games.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Points</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {games.map((game) => (
                <TableRow key={game._id}>
                  <TableCell className="font-medium">
                    {game.name || 'Untitled'}
                  </TableCell>
                  <TableCell>
                    {GAME_TYPES.find((t) => t.value === game.type)?.label || game.type}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        game.difficulty === 'easy'
                          ? 'bg-green-100 text-green-700'
                          : game.difficulty === 'medium'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {game.difficulty}
                    </span>
                  </TableCell>
                  <TableCell>{game.points}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => navigate(`/games/edit/${game._id}`)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(game._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
