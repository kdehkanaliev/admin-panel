import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/ui/card";
import { api, type GameType } from "../lib/api";

export default function GameTypes() {
  const navigate = useNavigate();
  const [gameTypes, setGameTypes] = useState<GameType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGameTypes();
  }, []);

  const loadGameTypes = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.gameTypes.getAll();
      // Filter only active game types
      const activeGameTypes = data.filter((gameType) => gameType.isActive);
      setGameTypes(activeGameTypes);
    } catch (err: any) {
      setError(err.message || "Failed to load game types");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGameTypeClick = (typeId: string) => {
    navigate(`/games?type=${typeId}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading game types...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Game Types</h1>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Game Types</h1>
        <p className="text-gray-500 mt-2">
          Select a game type to view all games of that type
        </p>
      </div>

      {gameTypes.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">
            No active game types found. Create and activate game types to see them here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {gameTypes.map((gameType) => (
            <Card
              key={gameType._id}
              className="cursor-pointer hover:shadow-lg transition-shadow overflow-hidden"
              onClick={() => handleGameTypeClick(gameType.identifier)}
            >
              <div className="flex flex-col items-center text-center">
                {/* Cover Image */}
                <div className="w-full h-48 overflow-hidden bg-gray-100">
                  <img
                    src={gameType.coverImage}
                    alt={gameType.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Content */}
                <div className="p-6 w-full">
                  <h3 className="text-xl font-semibold">{gameType.name}</h3>
                  {gameType.description && (
                    <p className="text-gray-500 text-sm mt-2">
                      {gameType.description}
                    </p>
                  )}
                  <p
                    className={`text-xs mt-2 ${
                      gameType.isActive ? "text-green-500" : "text-red-500"
                    }`}
                  >
                    <code>{gameType.identifier}</code>
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
