import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Pencil, Trash2, Volume2, Eye } from "lucide-react";
import { api, type ColoringBook } from "../lib/api";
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
import { Select } from "../components/ui/select";
import { Badge } from "../components/ui/badge";

const THEMES = [
  "all",
  "animals",
  "nature",
  "objects",
  "vehicles",
  "food",
  "people",
  "buildings",
  "toys",
  "other",
];

export default function ColoringBooks() {
  const navigate = useNavigate();
  const [coloringBooks, setColoringBooks] = useState<ColoringBook[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<ColoringBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [bookToDelete, setBookToDelete] = useState<ColoringBook | null>(null);
  const [bookToPreview, setBookToPreview] = useState<ColoringBook | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<string>("all");

  useEffect(() => {
    loadColoringBooks();
  }, []);

  useEffect(() => {
    filterBooks();
  }, [selectedTheme, coloringBooks]);

  const loadColoringBooks = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.coloringBooks.getAll();
      setColoringBooks(data);
    } catch (err: any) {
      setError(err.message || "Failed to load coloring books");
    } finally {
      setIsLoading(false);
    }
  };

  const filterBooks = () => {
    if (selectedTheme === "all") {
      setFilteredBooks(coloringBooks);
    } else {
      setFilteredBooks(
        coloringBooks.filter((book) => book.theme === selectedTheme)
      );
    }
  };

  const handleDelete = async () => {
    if (!bookToDelete) return;

    try {
      setIsDeleting(true);
      await api.coloringBooks.delete(bookToDelete._id);
      setColoringBooks(coloringBooks.filter((b) => b._id !== bookToDelete._id));
      setDeleteDialogOpen(false);
      setBookToDelete(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete coloring book");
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

  const getThemeBadgeColor = (theme: string) => {
    const colors: Record<string, string> = {
      animals: "bg-green-100 text-green-800",
      nature: "bg-emerald-100 text-emerald-800",
      objects: "bg-blue-100 text-blue-800",
      vehicles: "bg-orange-100 text-orange-800",
      food: "bg-yellow-100 text-yellow-800",
      people: "bg-purple-100 text-purple-800",
      buildings: "bg-gray-100 text-gray-800",
      toys: "bg-pink-100 text-pink-800",
      other: "bg-slate-100 text-slate-800",
    };
    return colors[theme] || colors.other;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading coloring books...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Coloring Books</h1>
        <Button onClick={() => navigate("/coloring-books/create")}>
          Add Coloring Book
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>
              All Coloring Books ({filteredBooks.length}
              {selectedTheme !== "all" && ` of ${coloringBooks.length}`})
            </CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Filter by theme:</span>
              <Select
                className="w-40"
                value={selectedTheme}
                onChange={(e) => setSelectedTheme(e.target.value)}
              >
                {THEMES.map((theme) => (
                  <option key={theme} value={theme}>
                    {theme.charAt(0).toUpperCase() + theme.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredBooks.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {selectedTheme === "all"
                ? "No coloring books found. Create your first coloring book to get started."
                : `No coloring books found for theme "${selectedTheme}".`}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Preview</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Theme</TableHead>
                  <TableHead>Audio</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBooks.map((book) => (
                  <TableRow key={book._id}>
                    <TableCell>
                      <div className="w-16 h-16 rounded border-2 border-gray-300 overflow-hidden bg-white flex items-center justify-center">
                        {book.thumbnail ? (
                          <img
                            src={book.thumbnail}
                            alt={book.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <img
                              src={book.svgImage}
                              alt={book.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{book.name}</TableCell>
                    <TableCell>
                      <Badge className={getThemeBadgeColor(book.theme)}>
                        {book.theme}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {book.finalResultAudio ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => playAudio(book.finalResultAudio!)}
                        >
                          <Volume2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <span className="text-gray-400 text-sm">No audio</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={book.isActive ? "default" : "secondary"}>
                        {book.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setBookToPreview(book);
                            setPreviewDialogOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            navigate(`/coloring-books/edit/${book._id}`)
                          }
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            setBookToDelete(book);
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
            <DialogTitle>Delete Coloring Book</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the coloring book "
              {bookToDelete?.name}"? This action cannot be undone.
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

      {/* Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{bookToPreview?.name}</DialogTitle>
            <DialogDescription>
              Theme:{" "}
              <Badge className={getThemeBadgeColor(bookToPreview?.theme || "")}>
                {bookToPreview?.theme}
              </Badge>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {bookToPreview?.svgImage && (
              <div className="border-2 border-gray-300 rounded p-4 bg-white">
                <img
                  src={bookToPreview.svgImage}
                  alt={bookToPreview.name}
                  className="w-full h-auto max-h-96 object-contain"
                />
              </div>
            )}
            {bookToPreview?.finalResultAudio && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => playAudio(bookToPreview.finalResultAudio!)}
                >
                  <Volume2 className="h-4 w-4 mr-2" />
                  Play Completion Audio
                </Button>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setPreviewDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
