import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, type Task } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Pencil, Eye } from 'lucide-react';

export const Tasks: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewTask, setPreviewTask] = useState<Task | null>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await api.tasks.getAll();
      setTasks(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load tasks');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!taskToDelete) return;

    try {
      setIsDeleting(true);
      await api.tasks.delete(taskToDelete._id);
      await loadTasks();
      setDeleteDialogOpen(false);
      setTaskToDelete(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to delete task');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-green-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'hard':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Tasks</h1>
          <p className="text-muted-foreground">Manage sentence assembly tasks</p>
        </div>
        <Button onClick={() => navigate('/tasks/create')}>
          <Plus className="mr-2 h-4 w-4" />
          Create Task
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Tasks</CardTitle>
          <CardDescription>
            {tasks.length} task{tasks.length !== 1 ? 's' : ''} total
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Content</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No tasks found. Create your first task to get started.
                  </TableCell>
                </TableRow>
              ) : (
                tasks.map((task) => (
                  <TableRow key={task._id}>
                    <TableCell className="font-medium">{task.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {task.type === 'assemble_sentence' ? 'Assemble' : 'Fill Gaps'}
                      </Badge>
                    </TableCell>
                    <TableCell>{task.level}</TableCell>
                    <TableCell>
                      <Badge className={getDifficultyColor(task.difficulty)}>
                        {task.difficulty}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {task.type === 'assemble_sentence' ? task.resultSentence : task.sentence}
                    </TableCell>
                    <TableCell>
                      <Badge variant={task.isActive ? 'default' : 'secondary'}>
                        {task.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setPreviewTask(task);
                            setPreviewDialogOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/tasks/edit/${task._id}`)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setTaskToDelete(task);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Task</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{taskToDelete?.title}"? This action cannot be undone.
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
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewTask?.title}</DialogTitle>
            <DialogDescription>{previewTask?.description}</DialogDescription>
          </DialogHeader>
          {previewTask && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold">Level</p>
                  <p className="text-sm text-muted-foreground">{previewTask.level}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold">Difficulty</p>
                  <Badge className={getDifficultyColor(previewTask.difficulty)}>
                    {previewTask.difficulty}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-semibold">Points</p>
                  <p className="text-sm text-muted-foreground">{previewTask.points || 10}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold">Time Limit</p>
                  <p className="text-sm text-muted-foreground">{previewTask.timeLimit || 60}s</p>
                </div>
              </div>

              {previewTask.type === 'assemble_sentence' && (
                <>
                  <div>
                    <p className="text-sm font-semibold mb-2">Result Sentence</p>
                    <p className="text-lg font-medium">{previewTask.resultSentence}</p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold mb-2">Words (in order)</p>
                    <div className="flex flex-wrap gap-2">
                      {previewTask.words
                        ?.sort((a, b) => a.order - b.order)
                        .map((word, index) => (
                          <Badge key={index} variant="outline">
                            {word.order + 1}. {word.word}
                          </Badge>
                        ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold mb-2">Correct Sequence</p>
                    <p className="text-sm text-muted-foreground">
                      {previewTask.correctSequence?.join(' → ')}
                    </p>
                  </div>
                </>
              )}

              {previewTask.type === 'fill_in_gaps' && (
                <>
                  <div>
                    <p className="text-sm font-semibold mb-2">Complete Sentence</p>
                    <p className="text-lg font-medium">{previewTask.sentence}</p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold mb-2">Gaps ({previewTask.gaps?.length})</p>
                    <div className="space-y-2">
                      {previewTask.gaps?.map((gap, index) => (
                        <div key={index} className="p-2 bg-muted rounded">
                          <p className="text-sm font-medium">Position {gap.order}</p>
                          <p className="text-xs text-muted-foreground">
                            Options: {gap.options.join(', ')}
                          </p>
                          <p className="text-xs text-green-600">
                            Correct: {gap.options[gap.correctAnswerIndex]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
