import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GameForm } from '@/components/GameForm';
import { api, ApiError } from '@/lib/api';
import type { Game } from '@/lib/api';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const CreateGame: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Get type from URL parameter
  const typeParam = searchParams.get('type') as Game['type'] | null;

  // Valid game types
  const validTypes: Game['type'][] = [
    'match_card',
    'odd_one_out',
    'write_letter',
    'word_builder',
    'shadow_match',
    'color_match',
    'sort_it',
    'look_and_find',
    'matching_pairs',
    'squares',
    'true_false'
  ];

  // Create initial data with type if valid
  const initialData: Partial<Game> | undefined =
    typeParam && validTypes.includes(typeParam)
      ? { type: typeParam }
      : undefined;

  const handleSubmit = async (gameData: Partial<Game>) => {
    try {
      await api.games.create(gameData as Omit<Game, 'id'>);
      navigate('/games/types');
    } catch (err) {
      if (err instanceof ApiError) {
        throw new Error(err.message);
      } else {
        throw new Error('Failed to create game');
      }
    }
  };

  const handleCancel = () => {
    navigate('/games/types');
  };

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
          <h1 className="text-3xl font-bold">Create New Game</h1>
          <p className="text-muted-foreground">Add a new game to the system</p>
        </div>
      </div>

      <GameForm
        initialData={initialData}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isEditing={false}
      />
    </div>
  );
};
