import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Pencil, Trash2 } from "lucide-react";
import { api, type GameType } from "../lib/api";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Badge } from "../components/ui/badge";

export default function GameTypesList() {
  const navigate = useNavigate();
  const [gameTypes, setGameTypes] = useState<GameType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [gameTypeToDelete, setGameTypeToDelete] = useState<GameType | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadGameTypes();
  }, []);

  const loadGameTypes = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.gameTypes.getAll();
      setGameTypes(data);
    } catch (err: any) {
      setError(err.message || "Failed to load game types");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!gameTypeToDelete) return;

    try {
      setIsDeleting(true);
      await api.gameTypes.delete(gameTypeToDelete._id);
      setGameTypes(gameTypes.filter((gt) => gt._id !== gameTypeToDelete._id));
      setDeleteDialogOpen(false);
      setGameTypeToDelete(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete game type");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading game types...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Game Types</h1>
        <Button onClick={() => navigate("/game-types/create")}>
          Add Game Type
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Game Types ({gameTypes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {gameTypes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No game types found. Create your first game type to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cover Image</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Identifier</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gameTypes.map((gameType) => (
                  <TableRow key={gameType._id}>
                    <TableCell>
                      <img
                        src={gameType.coverImage}
                        alt={gameType.name}
                        className="w-16 h-16 object-cover rounded border-2 border-gray-300"
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {gameType.name}
                    </TableCell>
                    <TableCell>
                      <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                        {gameType.identifier}
                      </code>
                    </TableCell>
                    <TableCell>
                      {gameType.description ? (
                        <span className="text-sm text-gray-600">
                          {gameType.description.length > 50
                            ? `${gameType.description.substring(0, 50)}...`
                            : gameType.description}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">
                          No description
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge
                          className={
                            gameType.isActive
                              ? "bg-green-500 hover:bg-green-600"
                              : "bg-red-500 hover:bg-red-600"
                          }
                        >
                          {gameType.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {gameType.isDynamic && (
                          <Badge className="bg-blue-500 hover:bg-blue-600">
                            Dynamic
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            navigate(`/game-types/edit/${gameType._id}`)
                          }
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {!gameType.isDynamic && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              setGameTypeToDelete(gameType);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Game Type</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the game type "
              {gameTypeToDelete?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
