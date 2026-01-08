import React, { useState, useEffect } from 'react';
import { api, ApiError } from '@/lib/api';
import type { Task } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Plus, Trash2, Search } from 'lucide-react';

const TASK_TYPES = [
    { value: 'assemble_sentence', label: 'Assemble Sentence' },
    { value: 'fill_in_gaps', label: 'Fill in Gaps' },
];

interface TaskSelectorProps {
    selectedTaskIds: string[];
    onChange: (taskIds: string[]) => void;
    defaultFilterType?: string;
}

export const TaskSelector: React.FC<TaskSelectorProps> = ({
    selectedTaskIds,
    onChange,
    defaultFilterType = '',
}) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [selectedTasks, setSelectedTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState(defaultFilterType);

    useEffect(() => {
        loadTasks();
    }, []);

    useEffect(() => {
        // Load full task details for selected IDs
        if (tasks.length > 0) {
            const selected = tasks.filter(t => {
                const taskId = t._id || (t as any).id;
                return selectedTaskIds.includes(taskId);
            });
            setSelectedTasks(selected);
        }
    }, [tasks, selectedTaskIds]);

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

    const getTaskId = (task: Task) => task._id || (task as any).id;

    const handleAddTask = (task: Task) => {
        const taskId = getTaskId(task);
        if (!selectedTaskIds.includes(taskId)) {
            onChange([...selectedTaskIds, taskId]);
        }
    };

    const handleRemoveTask = (taskId: string) => {
        onChange(selectedTaskIds.filter(id => id !== taskId));
    };

    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            TASK_TYPES.find(t => t.value === task.type)?.label.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = !filterType || task.type === filterType;
        const notSelected = !selectedTaskIds.includes(getTaskId(task));
        return matchesSearch && matchesType && notSelected;
    });

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-6">
                    <p className="text-muted-foreground text-center">Loading tasks...</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Selected Tasks ({selectedTasks.length})</CardTitle>
                    <CardDescription>
                        Tasks added to this course. Students will complete these tasks.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                        <p className="text-sm text-blue-800">
                            <strong>ℹ️ Automatic Sync:</strong> When you add or remove tasks here, each task's "Related Course" field is automatically updated to reflect this course.
                        </p>
                    </div>
                    {selectedTasks.length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">
                            No tasks selected. Add tasks from the list below.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {selectedTasks.map((task, index) => (
                                <div
                                    key={task._id}
                                    className="flex items-center justify-between p-3 border rounded-md bg-accent/50"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="text-sm font-medium text-muted-foreground">
                                            #{index + 1}
                                        </span>
                                        <div>
                                            <p className="font-medium">{task.title || 'Untitled'}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {TASK_TYPES.find(t => t.value === task.type)?.label} - {task.difficulty}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleRemoveTask(task._id)}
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
                    <CardTitle>Add Tasks</CardTitle>
                    <CardDescription>
                        Search and add tasks to this course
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
                            <Label htmlFor="task-search">Search Tasks</Label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="task-search"
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search by title or type..."
                                    className="pl-9"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="task-filter-type">Filter by Type</Label>
                            <Select
                                id="task-filter-type"
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value)}
                            >
                                <option value="">All Types</option>
                                {TASK_TYPES.map((type) => (
                                    <option key={type.value} value={type.value}>
                                        {type.label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="border rounded-md max-h-96 overflow-y-auto">
                        {filteredTasks.length === 0 ? (
                            <p className="text-muted-foreground text-center py-8">
                                {searchTerm || filterType ? 'No tasks found matching your search.' : 'All available tasks have been added.'}
                            </p>
                        ) : (
                            <div className="divide-y">
                                {filteredTasks.map((task) => (
                                    <div
                                        key={task._id}
                                        className="flex items-center justify-between p-3 hover:bg-accent/50 transition-colors"
                                    >
                                        <div>
                                            <p className="font-medium">{task.title || 'Untitled'}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {TASK_TYPES.find(t => t.value === task.type)?.label} - {task.difficulty} - {task.points} pts
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleAddTask(task)}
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
