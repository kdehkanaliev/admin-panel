import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Trash2, Eye, Plus } from "lucide-react";
import { api, type Scene } from "../lib/api";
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

export default function Scenes() {
  const navigate = useNavigate();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [sceneToDelete, setSceneToDelete] = useState<Scene | null>(null);
  const [sceneToPreview, setSceneToPreview] = useState<Scene | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadScenes();
  }, []);

  const loadScenes = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.scenes.getAll({ limit: 100 });
      console.log(JSON.stringify(result.data, null, 2));
      setScenes(result.data);
    } catch (err: any) {
      setError(err.message || "Failed to load scenes");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!sceneToDelete) return;

    try {
      setIsDeleting(true);
      await api.scenes.delete(sceneToDelete._id);
      setScenes(scenes.filter((s) => s._id !== sceneToDelete._id));
      setDeleteDialogOpen(false);
      setSceneToDelete(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete scene");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading scenes...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Scenes (Drag & Drop)</h1>
        <Button onClick={() => navigate("/scenes/create")}>
          <Plus className="h-4 w-4 mr-2" />
          Create Scene
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Scenes ({scenes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {scenes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No scenes found. Create your first scene to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Preview</TableHead>
                  <TableHead>Statements</TableHead>
                  <TableHead>Objects</TableHead>
                  <TableHead>Drop Zones</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scenes.map((scene) => (
                  <TableRow key={scene._id}>
                    <TableCell>
                      <div className="w-20 h-14 rounded border overflow-hidden bg-gray-50">
                        <img
                          src={scene.image_url}
                          alt="Scene"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="font-medium max-w-xs">
                      <div className="space-y-0.5">
                        {scene.objects?.map((obj) => (
                          <p key={obj._id} className="truncate text-sm">{obj.statement}</p>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {scene.objects?.length || 0} objects
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {scene.drop_zones?.length || 0} zones
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={scene.isActive ? "default" : "secondary"}>
                        {scene.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSceneToPreview(scene);
                            setPreviewDialogOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            setSceneToDelete(scene);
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
            <DialogTitle>Delete Scene</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this scene? This action cannot be
              undone.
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
            <DialogTitle>Scene Preview</DialogTitle>
            <DialogDescription>
              {sceneToPreview?.objects?.map((obj) => (
                <span key={obj._id} className="block">{obj.statement}</span>
              ))}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {sceneToPreview?.image_url && (
              <div className="relative border rounded overflow-hidden bg-white">
                <img
                  src={sceneToPreview.image_url}
                  alt="Scene"
                  className="w-full h-auto"
                />
                {sceneToPreview.drop_zones?.map((zone, i) => (
                  <div
                    key={i}
                    className="absolute border-2 border-blue-500 bg-blue-500/20 rounded"
                    style={{
                      left: `${zone.x_min * 100}%`,
                      top: `${zone.y_min * 100}%`,
                      width: `${(zone.x_max - zone.x_min) * 100}%`,
                      height: `${(zone.y_max - zone.y_min) * 100}%`,
                    }}
                  >
                    <span className="absolute -top-5 left-0 text-xs bg-blue-500 text-white px-1 rounded">
                      {sceneToPreview.objects?.find(
                        (o) => o._id === zone.object_id
                      )?.name || `Zone ${i + 1}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {sceneToPreview?.objects && sceneToPreview.objects.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Objects:</h4>
                <div className="flex gap-3 flex-wrap">
                  {sceneToPreview.objects.map((obj) => (
                    <div
                      key={obj._id}
                      className="flex items-center gap-2 border rounded px-2 py-1"
                    >
                      <img
                        src={obj.image_url}
                        alt={obj.name}
                        className="w-8 h-8 object-contain"
                      />
                      <div>
                        <span className="text-sm font-medium">{obj.name}</span>
                        <p className="text-xs text-muted-foreground">{obj.statement}</p>
                      </div>
                    </div>
                  ))}
                </div>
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
