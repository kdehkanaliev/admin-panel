import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Pencil, Trash2, Volume2 } from "lucide-react";
import { api, type Color } from "../lib/api";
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

export default function Colors() {
  const navigate = useNavigate();
  const [colors, setColors] = useState<Color[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [colorToDelete, setColorToDelete] = useState<Color | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadColors();
  }, []);

  const loadColors = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.colors.getAll();
      setColors(data);
    } catch (err: any) {
      setError(err.message || "Failed to load colors");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!colorToDelete) return;

    try {
      setIsDeleting(true);
      await api.colors.delete(colorToDelete._id);
      setColors(colors.filter((c) => c._id !== colorToDelete._id));
      setDeleteDialogOpen(false);
      setColorToDelete(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete color");
    } finally {
      setIsDeleting(false);
    }
  };

  const playAudio = (audioUrl: string) => {
    const audio = new Audio(audioUrl);
    audio.play().catch((err) => {
      console.error("Failed to play audio:", err);
      setError("Failed to play audio");
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading colors...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Colors</h1>
        <Button onClick={() => navigate("/colors/create")}>Add Color</Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Colors ({colors.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {colors.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No colors found. Create your first color to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Color</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Hex Code</TableHead>
                  <TableHead>Audio</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {colors.map((color) => (
                  <TableRow key={color._id}>
                    <TableCell>
                      <div
                        className="w-10 h-10 rounded border-2 border-gray-300"
                        style={{ backgroundColor: color.hexCode }}
                        title={color.hexCode}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{color.name}</TableCell>
                    <TableCell>
                      <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                        {color.hexCode}
                      </code>
                    </TableCell>
                    <TableCell>
                      {color.audio ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => playAudio(color.audio!)}
                        >
                          <Volume2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <span className="text-gray-400 text-sm">No audio</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={color.isActive ? "default" : "secondary"}>
                        {color.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/colors/edit/${color._id}`)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            setColorToDelete(color);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
            <DialogTitle>Delete Color</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the color "{colorToDelete?.name}"?
              This action cannot be undone.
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
