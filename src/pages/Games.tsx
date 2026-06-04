import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '@/lib/api';
import type { Game, GameType } from '@/lib/api';
import { AudioChoiceRocketAssets } from '@/components/AudioChoiceRocketAssets';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, ArrowLeft, Image } from 'lucide-react';

// Format identifier to display label (e.g., "rolling_select" -> "Rolling Select")
function formatIdentifier(identifier: string): string {
  return identifier
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

const DYNAMIC_GAME_TYPES = new Set(['chain_word', 'audio_choice']);

type DynamicGame = Game & { isDynamic?: boolean };

export const Games: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [games, setGames] = useState<Game[]>([]);
  const [gameTypes, setGameTypes] = useState<GameType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const [filters] = useState({
    type: searchParams.get('type') || '',
    difficulty: '',
  });

  useEffect(() => {
    if (filters.type === 'drag_and_drop') {
      navigate('/scenes', { replace: true });
      return;
    }
    loadGameTypes();
  }, []);

  useEffect(() => {
    if (filters.type === 'drag_and_drop') return;
    loadGames();
  }, [filters]);

  const loadGameTypes = async () => {
    try {
      const data = await api.gameTypes.getAll();
      setGameTypes(data);
    } catch {
      // Silently fail - we'll use formatted identifier as fallback
    }
  };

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

  const getTypeLabel = (identifier: string): string => {
    const gt = gameTypes.find((t) => t.identifier === identifier);
    return gt ? gt.name : formatIdentifier(identifier);
  };

  const currentTypeLabel = filters.type ? getTypeLabel(filters.type) : '';
  const currentTypeIsDynamic = Boolean(filters.type && DYNAMIC_GAME_TYPES.has(filters.type));
  const isDynamicGame = (game: DynamicGame) =>
    Boolean(game.isDynamic || DYNAMIC_GAME_TYPES.has(game.type));
  const isAudioChoiceGame = (game: Game) => game.type === 'audio_choice';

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
            {currentTypeLabel ? `${currentTypeLabel} Games` : 'Games'}
          </h1>
          <p className="text-muted-foreground">
            {currentTypeLabel
              ? `Manage ${currentTypeLabel} game content`
              : 'Manage game content across all types'
            }
          </p>
        </div>
        {currentTypeIsDynamic ? (
          <Button onClick={() => navigate(`/game-types/edit/${filters.type}`)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit Game Type
          </Button>
        ) : (
          <Button onClick={() => navigate(`/games/create${filters.type ? `?type=${filters.type}` : ''}`)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Game
          </Button>
        )}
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
          <CardTitle>All "{currentTypeLabel}" Games</CardTitle>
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
              {games.map((game) => {
                const dynamicGame = isDynamicGame(game);

                return (
                  <TableRow key={game._id}>
                    <TableCell className="font-medium">
                      {game.name || 'Untitled'}
                    </TableCell>
                    <TableCell>
                      {getTypeLabel(game.type)}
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
                      {isAudioChoiceGame(game) && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Upload word image and audio"
                          onClick={() => setAssetDialogOpen(true)}
                        >
                          <Image className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate(dynamicGame ? `/game-types/edit/${game.type}` : `/games/edit/${game._id}`)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {!dynamicGame && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(game._id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={assetDialogOpen} onOpenChange={setAssetDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Rocket Word Assets</DialogTitle>
            <DialogDescription>
              Add images and audio for words used by the Audio Choice Rocket game.
            </DialogDescription>
          </DialogHeader>
          <AudioChoiceRocketAssets />
        </DialogContent>
      </Dialog>
    </div>
  );
};
