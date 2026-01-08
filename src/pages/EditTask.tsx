import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type Course } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { FileUpload } from '@/components/FileUpload';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Plus,
  Trash2,
  GripVertical,
  ArrowLeft,
  Check,
  X,
} from 'lucide-react';

interface WordFormData {
  word: string;
  audio: string;
  order: number;
}

interface GapFormData {
  order: number;
  audio: string;
  options: string[];
  correctAnswerIndex: number;
}

interface TaskFormData {
  type: 'assemble_sentence' | 'fill_in_gaps';
  title: string;
  description: string;
  level: number;
  difficulty: 'easy' | 'medium' | 'hard';

  // Assemble sentence fields
  resultSentence?: string;
  finalSentenceAudio?: string;
  words?: WordFormData[];

  // Fill in gaps fields
  sentence?: string;
  sentenceAudio?: string;
  gaps?: GapFormData[];

  // Common fields
  video?: string;
  audio?: string;
  points?: number;
  timeLimit?: number;
  relatedLetters?: string[];
  relatedCourse?: string;
  isActive: boolean;
}

const emptyWord: WordFormData = { word: '', audio: '', order: 0 };
const emptyGap: GapFormData = { order: 1, audio: '', options: ['', ''], correctAnswerIndex: 0 };

export const EditTask: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const [formData, setFormData] = useState<TaskFormData>({
    type: 'assemble_sentence',
    title: '',
    description: '',
    level: 1,
    difficulty: 'easy',
    resultSentence: '',
    finalSentenceAudio: '',
    words: [{ ...emptyWord }],
    points: 10,
    timeLimit: 60,
    isActive: true,
  });

  useEffect(() => {
    loadTask();
    loadRelatedData();
  }, [id]);

  const loadTask = async () => {
    if (!id) {
      navigate('/tasks');
      return;
    }

    try {
      setIsLoading(true);
      const task = await api.tasks.getById(id);
      console.log("task", JSON.stringify(task))

      // Extract course ID if relatedCourse is populated
      const relatedCourseId = task.relatedCourse
        ? (typeof task.relatedCourse === 'string'
          ? task.relatedCourse
          : (task.relatedCourse as any)._id || (task.relatedCourse as any).id)
        : undefined;

      if (task.type === 'assemble_sentence') {
        setFormData({
          type: task.type,
          title: task.title,
          description: task.description,
          level: task.level,
          difficulty: task.difficulty,
          resultSentence: task.resultSentence || '',
          finalSentenceAudio: task.finalSentenceAudio || '',
          words: task.words?.sort((a, b) => a.order - b.order) || [{ ...emptyWord }],
          video: task.video,
          audio: task.audio,
          points: task.points,
          timeLimit: task.timeLimit,
          relatedLetters: task.relatedLetters,
          relatedCourse: relatedCourseId,
          isActive: task.isActive,
        });
      } else if (task.type === 'fill_in_gaps') {
        setFormData({
          type: task.type,
          title: task.title,
          description: task.description,
          level: task.level,
          difficulty: task.difficulty,
          sentence: task.sentence || '',
          sentenceAudio: task.sentenceAudio || '',
          gaps: task.gaps?.sort((a, b) => a.order - b.order) || [{ ...emptyGap }],
          video: task.video,
          audio: task.audio,
          points: task.points,
          timeLimit: task.timeLimit,
          relatedLetters: task.relatedLetters,
          relatedCourse: relatedCourseId,
          isActive: task.isActive,
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load task');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadRelatedData = async () => {
    try {
      const coursesData = await api.courses.getAll();
      setCourses(coursesData);
    } catch (err) {
      console.error('Failed to load related data:', err);
    }
  };

  const handleAddWord = () => {
    const currentWords = formData.words || [];
    setFormData({
      ...formData,
      words: [...currentWords, { ...emptyWord, order: currentWords.length }],
    });
  };

  const handleRemoveWord = (index: number) => {
    const currentWords = formData.words || [];
    const newWords = currentWords.filter((_, i) => i !== index);
    const reorderedWords = newWords.map((word, i) => ({ ...word, order: i }));
    setFormData({ ...formData, words: reorderedWords });
  };

  const handleWordChange = (index: number, field: keyof WordFormData, value: string | number) => {
    const currentWords = formData.words || [];
    const newWords = [...currentWords];
    newWords[index] = { ...newWords[index], [field]: value };
    setFormData({ ...formData, words: newWords });
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const currentWords = formData.words || [];
    const newWords = [...currentWords];
    const draggedWord = newWords[draggedIndex];
    newWords.splice(draggedIndex, 1);
    newWords.splice(index, 0, draggedWord);

    const reorderedWords = newWords.map((word, i) => ({ ...word, order: i }));
    setFormData({ ...formData, words: reorderedWords });
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const moveWord = (index: number, direction: 'up' | 'down') => {
    const currentWords = formData.words || [];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= currentWords.length) return;

    const newWords = [...currentWords];
    [newWords[index], newWords[newIndex]] = [newWords[newIndex], newWords[index]];

    const reorderedWords = newWords.map((word, i) => ({ ...word, order: i }));
    setFormData({ ...formData, words: reorderedWords });
  };

  // Fill in Gaps handlers
  const handleAddGap = () => {
    const maxOrder = Math.max(0, ...(formData.gaps || []).map(g => g.order));
    setFormData({
      ...formData,
      gaps: [...(formData.gaps || []), { ...emptyGap, order: maxOrder + 1 }],
    });
  };

  const handleRemoveGap = (index: number) => {
    const newGaps = (formData.gaps || []).filter((_, i) => i !== index);
    setFormData({ ...formData, gaps: newGaps });
  };

  const handleGapChange = (index: number, field: keyof GapFormData, value: any) => {
    const newGaps = [...(formData.gaps || [])];
    newGaps[index] = { ...newGaps[index], [field]: value };
    setFormData({ ...formData, gaps: newGaps });
  };

  const handleAddOption = (gapIndex: number) => {
    const newGaps = [...(formData.gaps || [])];
    newGaps[gapIndex] = {
      ...newGaps[gapIndex],
      options: [...newGaps[gapIndex].options, ''],
    };
    setFormData({ ...formData, gaps: newGaps });
  };

  const handleRemoveOption = (gapIndex: number, optionIndex: number) => {
    const newGaps = [...(formData.gaps || [])];
    const newOptions = newGaps[gapIndex].options.filter((_, i) => i !== optionIndex);
    newGaps[gapIndex] = {
      ...newGaps[gapIndex],
      options: newOptions,
      correctAnswerIndex: newGaps[gapIndex].correctAnswerIndex >= newOptions.length ? 0 : newGaps[gapIndex].correctAnswerIndex,
    };
    setFormData({ ...formData, gaps: newGaps });
  };

  const handleOptionChange = (gapIndex: number, optionIndex: number, value: string) => {
    const newGaps = [...(formData.gaps || [])];
    const newOptions = [...newGaps[gapIndex].options];
    newOptions[optionIndex] = value;
    newGaps[gapIndex] = { ...newGaps[gapIndex], options: newOptions };
    setFormData({ ...formData, gaps: newGaps });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Common validation
    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    // Type-specific validation
    if (formData.type === 'assemble_sentence') {
      if (!formData.resultSentence?.trim()) {
        setError('Result sentence is required');
        return;
      }
      const currentWords = formData.words || [];
      if (currentWords.length === 0) {
        setError('At least one word is required');
        return;
      }
      if (currentWords.some(w => !w.word.trim())) {
        setError('All words must have text');
        return;
      }
    } else if (formData.type === 'fill_in_gaps') {
      if (!formData.sentence?.trim()) {
        setError('Sentence is required');
        return;
      }
      if (!formData.gaps || formData.gaps.length === 0) {
        setError('At least one gap is required');
        return;
      }
      if (formData.gaps.some(g => g.options.length < 2)) {
        setError('Each gap must have at least 2 options');
        return;
      }
      if (formData.gaps.some(g => g.options.some(opt => !opt.trim()))) {
        setError('All options must have text');
        return;
      }

      // Validate gap orders
      const sentenceWords = formData.sentence.trim().split(/\s+/);
      const invalidGaps = formData.gaps.filter(g => g.order < 1 || g.order > sentenceWords.length);
      if (invalidGaps.length > 0) {
        setError(`Gap orders must be between 1 and ${sentenceWords.length} (sentence word count)`);
        return;
      }
    }

    try {
      setIsSubmitting(true);

      let taskData: any = {
        type: formData.type,
        title: formData.title,
        description: formData.description,
        level: formData.level,
        difficulty: formData.difficulty,
        video: formData.video,
        audio: formData.audio,
        points: formData.points || 10,
        timeLimit: formData.timeLimit || 60,
        relatedLetters: formData.relatedLetters,
        relatedCourse: formData.relatedCourse,
        isActive: formData.isActive,
      };

      if (formData.type === 'assemble_sentence') {
        const correctSequence = (formData.words || []).map((_, index) => index);
        taskData = {
          ...taskData,
          resultSentence: formData.resultSentence,
          finalSentenceAudio: formData.finalSentenceAudio,
          words: formData.words,
          correctSequence,
        };
      } else {
        taskData = {
          ...taskData,
          sentence: formData.sentence,
          sentenceAudio: formData.sentenceAudio,
          gaps: formData.gaps,
        };
      }

      await api.tasks.update(id!, taskData);
      navigate('/tasks');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to update task');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSentencePreview = () => {
    if (formData.type === 'assemble_sentence') {
      const currentWords = formData.words || [];
      return currentWords
        .filter(w => w.word.trim())
        .map(w => w.word)
        .join(' ');
    } else if (formData.type === 'fill_in_gaps' && formData.sentence) {
      const words = formData.sentence.split(/\s+/);
      const gapPositions = new Set((formData.gaps || []).map(g => g.order));
      return words.map((word, index) =>
        gapPositions.has(index + 1) ? '____' : word
      ).join(' ');
    }
    return '';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading task...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/tasks')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Edit Task</h1>
          <p className="text-muted-foreground">Update task details and settings</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Task details and settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Build a Simple Sentence"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe what students will learn..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="level">Level</Label>
                <Input
                  id="level"
                  type="number"
                  min="1"
                  max="10"
                  value={formData.level}
                  onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) || 1 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select
                  id="difficulty"
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>

              <div className="flex items-center space-x-2 pt-8">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="points">Points</Label>
                <Input
                  id="points"
                  type="number"
                  min="1"
                  value={formData.points}
                  onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) || 10 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="timeLimit">Time Limit (seconds)</Label>
                <Input
                  id="timeLimit"
                  type="number"
                  min="10"
                  value={formData.timeLimit}
                  onChange={(e) => setFormData({ ...formData, timeLimit: parseInt(e.target.value) || 60 })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Type-specific sections */}
        {formData.type === 'assemble_sentence' && (
          <>
            {/* Result Sentence */}
            <Card>
              <CardHeader>
                <CardTitle>Target Sentence</CardTitle>
                <CardDescription>The correct sentence students need to build</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resultSentence">Result Sentence *</Label>
                  <Input
                    id="resultSentence"
                    value={formData.resultSentence}
                    onChange={(e) => setFormData({ ...formData, resultSentence: e.target.value })}
                    placeholder="e.g., The cat is sleeping"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Final Sentence Audio</Label>
                  <FileUpload
                    value={formData.finalSentenceAudio}
                    onChange={(base64) => setFormData({ ...formData, finalSentenceAudio: base64 })}
                    accept="audio/*"
                    label="Upload sentence pronunciation"
                  />
                </div>

                {getSentencePreview() && (
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm font-semibold mb-2">Current Word Order Preview:</p>
                    <p className="text-lg">{getSentencePreview()}</p>
                    {getSentencePreview() !== formData.resultSentence && (
                      <p className="text-sm text-amber-600 mt-2 flex items-center gap-1">
                        <X className="h-4 w-4" />
                        Words don't match target sentence
                      </p>
                    )}
                    {getSentencePreview() === formData.resultSentence && formData.resultSentence && (
                      <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                        <Check className="h-4 w-4" />
                        Words match target sentence
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Words Section - Enhanced UX */}
            <Card>
              <CardHeader>
                <CardTitle>Words (Drag to Reorder)</CardTitle>
                <CardDescription>
                  Arrange words in the correct order. Students will see them shuffled.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {(formData.words || []).map((word, index) => (
                    <div
                      key={index}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragEnd={handleDragEnd}
                      className={`flex items-start gap-3 p-4 border rounded-lg transition-all ${draggedIndex === index
                        ? 'opacity-50 border-dashed'
                        : 'hover:border-primary hover:shadow-sm'
                        }`}
                    >
                      <div className="flex flex-col items-center gap-1 pt-2">
                        <GripVertical className="h-5 w-5 text-muted-foreground cursor-move" />
                        <Badge variant="secondary" className="text-xs">
                          {index + 1}
                        </Badge>
                      </div>

                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Word Text *</Label>
                            <Input
                              value={word.word}
                              onChange={(e) => handleWordChange(index, 'word', e.target.value)}
                              placeholder="Enter word..."
                              className="h-9"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Word Audio</Label>
                            <FileUpload
                              value={word.audio}
                              onChange={(base64) => handleWordChange(index, 'audio', base64)}
                              accept="audio/*"
                              label={word.audio ? 'Change audio' : 'Upload audio'}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => moveWord(index, 'up')}
                          disabled={index === 0}
                        >
                          ↑
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => moveWord(index, 'down')}
                          disabled={index === (formData.words || []).length - 1}
                        >
                          ↓
                        </Button>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveWord(index)}
                        disabled={(formData.words || []).length === 1}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </div>

                <Button type="button" variant="outline" onClick={handleAddWord} className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Word
                </Button>
              </CardContent>
            </Card>
          </>
        )}

        {formData.type === 'fill_in_gaps' && (
          <>
            {/* Sentence */}
            <Card>
              <CardHeader>
                <CardTitle>Complete Sentence</CardTitle>
                <CardDescription>The full sentence with all words</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sentence">Sentence *</Label>
                  <Input
                    id="sentence"
                    value={formData.sentence}
                    onChange={(e) => setFormData({ ...formData, sentence: e.target.value })}
                    placeholder="e.g., The cat sat on the mat"
                  />
                  {formData.sentence && (
                    <p className="text-xs text-muted-foreground">
                      Word count: {formData.sentence.trim().split(/\s+/).length}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Sentence Audio</Label>
                  <FileUpload
                    value={formData.sentenceAudio}
                    onChange={(base64) => setFormData({ ...formData, sentenceAudio: base64 })}
                    accept="audio/*"
                    label="Upload sentence pronunciation"
                  />
                </div>

                {getSentencePreview() && (
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm font-semibold mb-2">Student Will See:</p>
                    <p className="text-lg">{getSentencePreview()}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Gaps Section */}
            <Card>
              <CardHeader>
                <CardTitle>Gaps (Missing Words)</CardTitle>
                <CardDescription>
                  Define which words to hide and the multiple choice options for each
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  {(formData.gaps || []).map((gap, gapIndex) => (
                    <div key={gapIndex} className="p-4 border rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge>Gap {gapIndex + 1}</Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveGap(gapIndex)}
                          disabled={(formData.gaps || []).length === 1}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className="text-xs">Word Position (1-indexed) *</Label>
                          <Input
                            type="number"
                            min="1"
                            value={gap.order}
                            onChange={(e) => handleGapChange(gapIndex, 'order', parseInt(e.target.value) || 1)}
                            placeholder="e.g., 2 for 2nd word"
                            className="h-9"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Word Audio</Label>
                          <FileUpload
                            value={gap.audio}
                            onChange={(base64) => handleGapChange(gapIndex, 'audio', base64)}
                            accept="audio/*"
                            label="Upload audio"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs">Multiple Choice Options (min 2) *</Label>
                        <div className="space-y-2">
                          {gap.options.map((option, optionIndex) => (
                            <div key={optionIndex} className="flex items-center gap-2">
                              <Input
                                value={option}
                                onChange={(e) => handleOptionChange(gapIndex, optionIndex, e.target.value)}
                                placeholder={`Option ${optionIndex + 1}`}
                                className="h-9"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveOption(gapIndex, optionIndex)}
                                disabled={gap.options.length <= 2}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleAddOption(gapIndex)}
                            className="w-full"
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            Add Option
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs">Correct Answer *</Label>
                        <Select
                          value={gap.correctAnswerIndex.toString()}
                          onChange={(e) => handleGapChange(gapIndex, 'correctAnswerIndex', parseInt(e.target.value))}
                          className="h-9"
                        >
                          {gap.options.map((option, optionIndex) => (
                            <option key={optionIndex} value={optionIndex}>
                              {option || `Option ${optionIndex + 1}`}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>

                <Button type="button" variant="outline" onClick={handleAddGap} className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Gap
                </Button>
              </CardContent>
            </Card>
          </>
        )}

        {/* Optional Media */}
        <Card>
          <CardHeader>
            <CardTitle>Optional Media</CardTitle>
            <CardDescription>Additional learning resources</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Instructional Video</Label>
              <FileUpload
                value={formData.video}
                onChange={(base64) => setFormData({ ...formData, video: base64 })}
                accept="video/*"
                label={formData.video ? 'Change video' : 'Upload video (optional)'}
              />
            </div>

            {formData.type === 'assemble_sentence' && (
              <div className="space-y-2">
                <Label>Background Audio</Label>
                <FileUpload
                  value={formData.audio}
                  onChange={(base64) => setFormData({ ...formData, audio: base64 })}
                  accept="audio/*"
                  label={formData.audio ? 'Change audio' : 'Upload audio (optional)'}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Related Content */}
        <Card>
          <CardHeader>
            <CardTitle>Related Content</CardTitle>
            <CardDescription>Link this task to a course</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-800">
                <strong>ℹ️ Automatic Sync:</strong> Changing the course will automatically update both this task and the course's task list. Removing the course will remove this task from that course.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="relatedCourse">Related Course</Label>
              <Select
                id="relatedCourse"
                value={formData.relatedCourse}
                onChange={(e) => setFormData({ ...formData, relatedCourse: e.target.value })}
              >
                <option value="">Select a course (optional)</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.title}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/tasks')}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
};
