import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { GameForm } from '@/components/GameForm';
import { api, ApiError } from '@/lib/api';
import type { Game } from '@/lib/api';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const EditGame: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [game, setGame] = useState<Game | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadGame();
  }, [id]);

  const loadGame = async () => {
    if (!id) {
      setError('No game ID provided');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError('');
      const data = await api.games.getById(id);
      setGame(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load game');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (gameData: Partial<Game>) => {
    if (!id) return;

    try {
      await api.games.update(id, gameData);
      navigate('/games/types');
    } catch (err) {
      if (err instanceof ApiError) {
        throw new Error(err.message);
      } else {
        throw new Error('Failed to update game');
      }
    }
  };

  const handleCancel = () => {
    navigate('/games/types');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Loading game...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/games/types')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-3xl font-bold">Edit Game</h1>
        </div>
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/games/types')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-3xl font-bold">Edit Game</h1>
        </div>
        <p className="text-muted-foreground">Game not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/games/types')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Edit Game</h1>
          <p className="text-muted-foreground">
            Update game details for {GAME_TYPES.find(t => t.value === game.type)?.label || game.type}
          </p>
        </div>
      </div>

      <GameForm
        initialData={game}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isEditing={true}
      />
    </div>
  );
};

const GAME_TYPES = [
  { value: 'match_card', label: 'Match Card' },
  { value: 'odd_one_out', label: 'Odd One Out' },
  { value: 'write_letter', label: 'Write the Letter' },
  { value: 'word_builder', label: 'Word Builder' },
  { value: 'shadow_match', label: 'Shadow Match' },
  { value: 'color_match', label: 'Color Match' },
  { value: 'sort_it', label: 'Sort It' },
  { value: 'look_and_find', label: 'Look & find' },
];
