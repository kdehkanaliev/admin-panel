import React, { useState, useEffect } from 'react';
import { api, ApiError } from '@/lib/api';
import type { Game } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Plus, Trash2, Search } from 'lucide-react';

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
  { value: 'squares', label: 'Vocabulary Squares' },
  { value: 'chain_word', label: 'Chain Word' },
  { value: 'car_game', label: 'Car Game' },
  { value: 'true_false', label: 'True or False' },
];

interface GameSelectorProps {
  selectedGameIds: string[];
  onChange: (gameIds: string[]) => void;
  defaultFilterType?: string;
}

export const GameSelector: React.FC<GameSelectorProps> = ({
  selectedGameIds,
  onChange,
  defaultFilterType = '',
}) => {
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGames, setSelectedGames] = useState<Game[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState(defaultFilterType);

  useEffect(() => {
    loadGames();
  }, []);

  useEffect(() => {
    // Load full game details for selected IDs
    if (games.length > 0) {
      const selected = games.filter(g => {
        const gameId = g._id || (g as any).id;
        return selectedGameIds.includes(gameId);
      });
      console.log("GameSelector - games:", games.length, "selectedGameIds:", selectedGameIds, "matched:", selected.length);
      setSelectedGames(selected);
    }
  }, [games, selectedGameIds]);

  const loadGames = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await api.games.getAll();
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

  const getGameId = (game: Game) => game._id || (game as any).id;

  const handleAddGame = (game: Game) => {
    const gameId = getGameId(game);
    if (!selectedGameIds.includes(gameId)) {
      onChange([...selectedGameIds, gameId]);
    }
  };

  const handleRemoveGame = (gameId: string) => {
    onChange(selectedGameIds.filter(id => id !== gameId));
  };

  const filteredGames = games.filter(game => {
    const matchesSearch = game.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      GAME_TYPES.find(t => t.value === game.type)?.label.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !filterType || game.type === filterType;
    const notSelected = !selectedGameIds.includes(getGameId(game));
    return matchesSearch && matchesType && notSelected;
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground text-center">Loading games...</p>
        </CardContent>
      </Card>
    );
  }
  console.log("s: ", selectedGames)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Selected Games ({selectedGames.length})</CardTitle>
          <CardDescription>
            Games added. Students will play these games.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {selectedGames.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">
              No games selected. Add games from the list below.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedGames.map((game, index) => (
                <div
                  key={game._id}
                  className="flex items-center justify-between p-3 border rounded-md bg-accent/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-muted-foreground">
                      #{index + 1}
                    </span>
                    <div>
                      <p className="font-medium">{game.name || 'Untitled'}</p>
                      <p className="text-sm text-muted-foreground">
                        {GAME_TYPES.find(t => t.value === game.type)?.label} - {game.difficulty}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveGame(game._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add Games</CardTitle>
          <CardDescription>
            Search and add games to this course
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Search Games</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name or type..."
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="filter-type">Filter by Type</Label>
              <Select
                id="filter-type"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="">All Types</option>
                {GAME_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="border rounded-md max-h-96 overflow-y-auto">
            {filteredGames.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                {searchTerm || filterType ? 'No games found matching your search.' : 'All available games have been added.'}
              </p>
            ) : (
              <div className="divide-y">
                {filteredGames.map((game) => (
                  <div
                    key={game._id}
                    className="flex items-center justify-between p-3 hover:bg-accent/50 transition-colors"
                  >
                    <div>
                      <p className="font-medium">{game.name || 'Untitled'}</p>
                      <p className="text-sm text-muted-foreground">
                        {GAME_TYPES.find(t => t.value === game.type)?.label} - {game.difficulty} - {game.points} pts
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddGame(game)}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
