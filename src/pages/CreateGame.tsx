import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GameForm } from '@/components/GameForm';
import { api, ApiError } from '@/lib/api';
import type { Game } from '@/lib/api';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const CreateGame: React.FC = () => {
  const navigate = useNavigate();

  const handleSubmit = async (gameData: Partial<Game>) => {
    try {
      await api.games.create(gameData as Omit<Game, 'id'>);
      navigate('/games');
    } catch (err) {
      if (err instanceof ApiError) {
        throw new Error(err.message);
      } else {
        throw new Error('Failed to create game');
      }
    }
  };

  const handleCancel = () => {
    navigate('/games');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/games')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create New Game</h1>
          <p className="text-muted-foreground">Add a new game to the system</p>
        </div>
      </div>

      <GameForm
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isEditing={false}
      />
    </div>
  );
};
