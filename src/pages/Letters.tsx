import React, { useState, useEffect, useRef } from 'react';
import { api, ApiError, type Letter } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FileUpload } from '@/components/FileUpload';
import {
  Plus,
  Trash2,
  Pencil,
  Copy,
  ChevronDown,
  ChevronUp,
  Pause,
  Volume2,
  Video,
  ArrowUp,
  ArrowDown,
  X,
  Image as ImageIcon,
  Music,
  Layers,
  Check,
  Gamepad2,
} from 'lucide-react';
import { GameSelector } from '@/components/GameSelector';

interface WordFormData {
  word: string;
  image: string;
  audio: string;
}

interface LetterFormData {
  letter: string;
  letter_sound: string;
  letter_video: string;
  words: WordFormData[];
  games: string[];
  isActive: boolean;
}

const emptyWord: WordFormData = { word: '', image: '', audio: '' };

const emptyFormData: LetterFormData = {
  letter: '',
  letter_sound: '',
  letter_video: '',
  words: [{ ...emptyWord }],
  games: [],
  isActive: true,
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const Letters: React.FC = () => {
  const [letters, setLetters] = useState<Letter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedLetter, setExpandedLetter] = useState<string | null>(null);

  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingLetterId, setEditingLetterId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [letterToDelete, setLetterToDelete] = useState<Letter | null>(null);
  const [videoPreviewOpen, setVideoPreviewOpen] = useState(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');

  // Form state
  const [formData, setFormData] = useState<LetterFormData>({ ...emptyFormData });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Audio playback state
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Video file input ref
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Bulk add state
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [selectedLetters, setSelectedLetters] = useState<Set<string>>(new Set());
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });

  useEffect(() => {
    loadLetters();
  }, []);

  const loadLetters = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await api.letters.getAll();
      setLetters(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load letters');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Audio playback
  const handlePlayAudio = (audioUrl: string, audioId: string) => {
    if (playingAudio === audioId) {
      audioRef.current?.pause();
      setPlayingAudio(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      audioRef.current = new Audio(audioUrl);
      audioRef.current.play();
      audioRef.current.onended = () => setPlayingAudio(null);
      setPlayingAudio(audioId);
    }
  };

  // Video preview
  const handleVideoPreview = (videoUrl: string) => {
    setVideoPreviewUrl(videoUrl);
    setVideoPreviewOpen(true);
  };

  // Dialog handlers
  const handleOpenCreateDialog = () => {
    setFormData({ ...emptyFormData, words: [{ ...emptyWord }] });
    setIsEditing(false);
    setEditingLetterId(null);
    setIsDialogOpen(true);
  };

  const handleOpenEditDialog = (letter: Letter) => {
    setFormData({
      letter: letter.letter,
      letter_sound: letter.letter_sound || '',
      letter_video: letter.letter_video || '',
      words: letter.words.length > 0 ? letter.words.map(w => ({ ...w })) : [{ ...emptyWord }],
      games: letter.games || [],
      isActive: letter.isActive,
    });
    setIsEditing(true);
    setEditingLetterId(letter._id);
    setIsDialogOpen(true);
  };

  const handleDuplicate = (letter: Letter) => {
    setFormData({
      letter: '',
      letter_sound: letter.letter_sound || '',
      letter_video: letter.letter_video || '',
      words: letter.words.map(w => ({ ...w })),
      games: letter.games || [],
      isActive: true,
    });
    setIsEditing(false);
    setEditingLetterId(null);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setFormData({ ...emptyFormData });
    setIsEditing(false);
    setEditingLetterId(null);
    setError('');
  };

  // Word management
  const handleAddWord = () => {
    setFormData(prev => ({
      ...prev,
      words: [...prev.words, { ...emptyWord }],
    }));
  };

  const handleRemoveWord = (index: number) => {
    setFormData(prev => ({
      ...prev,
      words: prev.words.filter((_, i) => i !== index),
    }));
  };

  const handleWordChange = (index: number, field: keyof WordFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      words: prev.words.map((word, i) =>
        i === index ? { ...word, [field]: value } : word
      ),
    }));
  };

  const handleMoveWord = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= formData.words.length) return;

    setFormData(prev => {
      const newWords = [...prev.words];
      [newWords[index], newWords[newIndex]] = [newWords[newIndex], newWords[index]];
      return { ...prev, words: newWords };
    });
  };

  // Video upload handler
  const handleVideoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (50MB max for videos)
    if (file.size > 50 * 1024 * 1024) {
      setError('Video file size must be less than 50MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({ ...prev, letter_video: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.letter || formData.letter.length !== 1) {
      setError('Letter must be a single character');
      return;
    }

    // Filter out empty words
    const validWords = formData.words.filter(w => w.word.trim() !== '');

    try {
      setIsSubmitting(true);

      const submitData = {
        letter: formData.letter.toUpperCase(),
        letter_sound: formData.letter_sound,
        letter_video: formData.letter_video,
        words: validWords,
        games: formData.games,
        isActive: formData.isActive,
      };

      if (isEditing && editingLetterId) {
        await api.letters.update(editingLetterId, submitData);
      } else {
        await api.letters.create(submitData);
      }

      handleCloseDialog();
      loadLetters();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(isEditing ? 'Failed to update letter' : 'Failed to create letter');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete handlers
  const handleDeleteClick = (letter: Letter) => {
    setLetterToDelete(letter);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!letterToDelete) return;

    try {
      setIsDeleting(true);
      await api.letters.delete(letterToDelete._id);
      setDeleteDialogOpen(false);
      setLetterToDelete(null);
      loadLetters();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to delete letter');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // Toggle expanded row
  const toggleExpand = (letterId: string) => {
    setExpandedLetter(prev => prev === letterId ? null : letterId);
  };

  // Bulk add handlers
  const handleOpenBulkDialog = () => {
    // Pre-select letters that don't exist yet
    const existingLetters = new Set(letters.map(l => l.letter.toUpperCase()));
    const availableLetters = ALPHABET.filter(l => !existingLetters.has(l));
    setSelectedLetters(new Set(availableLetters));
    setBulkDialogOpen(true);
  };

  const handleCloseBulkDialog = () => {
    setBulkDialogOpen(false);
    setSelectedLetters(new Set());
    setBulkProgress({ current: 0, total: 0 });
    setError('');
  };

  const toggleLetterSelection = (letter: string) => {
    setSelectedLetters(prev => {
      const newSet = new Set(prev);
      if (newSet.has(letter)) {
        newSet.delete(letter);
      } else {
        newSet.add(letter);
      }
      return newSet;
    });
  };

  const selectAllLetters = () => {
    const existingLetters = new Set(letters.map(l => l.letter.toUpperCase()));
    const availableLetters = ALPHABET.filter(l => !existingLetters.has(l));
    setSelectedLetters(new Set(availableLetters));
  };

  const deselectAllLetters = () => {
    setSelectedLetters(new Set());
  };

  const handleBulkSubmit = async () => {
    if (selectedLetters.size === 0) {
      setError('Please select at least one letter');
      return;
    }

    setError('');
    setIsBulkSubmitting(true);
    setBulkProgress({ current: 0, total: selectedLetters.size });

    const lettersToCreate = Array.from(selectedLetters).sort();
    let successCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < lettersToCreate.length; i++) {
      const letter = lettersToCreate[i];
      setBulkProgress({ current: i + 1, total: lettersToCreate.length });

      try {
        await api.letters.create({
          letter: letter,
          letter_sound: '',
          letter_video: '',
          words: [],
          isActive: true,
        });
        successCount++;
      } catch (err) {
        if (err instanceof ApiError) {
          errors.push(`${letter}: ${err.message}`);
        } else {
          errors.push(`${letter}: Failed to create`);
        }
      }
    }

    setIsBulkSubmitting(false);

    if (errors.length > 0) {
      setError(`Created ${successCount} letters. Errors: ${errors.join(', ')}`);
    }

    if (successCount > 0) {
      loadLetters();
    }

    if (errors.length === 0) {
      handleCloseBulkDialog();
    }
  };

  // Get existing letters for the bulk dialog
  const existingLettersSet = new Set(letters.map(l => l.letter.toUpperCase()));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Loading letters...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Letters</h1>
          <p className="text-muted-foreground">Manage alphabet letters with sounds, videos, and words</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleOpenBulkDialog}>
            <Layers className="mr-2 h-4 w-4" />
            Bulk Add
          </Button>
          <Button onClick={handleOpenCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Add Letter
          </Button>
        </div>
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Letters</CardTitle>
          <CardDescription>A list of all alphabet letters with their associated content</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Letter</TableHead>
                <TableHead>Words</TableHead>
                <TableHead>Games</TableHead>
                <TableHead className="w-24">Sound</TableHead>
                <TableHead className="w-24">Video</TableHead>
                <TableHead className="w-24">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {letters.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No letters found. Add your first letter to get started.
                  </TableCell>
                </TableRow>
              ) : (
                letters.map((letter) => (
                  <React.Fragment key={letter._id}>
                    <TableRow className="cursor-pointer hover:bg-muted/50">
                      <TableCell
                        className="font-bold text-2xl"
                        onClick={() => toggleExpand(letter._id)}
                      >
                        {letter.letter}
                      </TableCell>
                      <TableCell onClick={() => toggleExpand(letter._id)}>
                        <span className="text-muted-foreground">
                          {letter.words.length} word{letter.words.length !== 1 ? 's' : ''}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Gamepad2 className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">
                            {letter.games?.length || 0}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {letter.letter_sound ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handlePlayAudio(letter.letter_sound, `sound-${letter._id}`)}
                          >
                            {playingAudio === `sound-${letter._id}` ? (
                              <Pause className="h-4 w-4 text-primary" />
                            ) : (
                              <Volume2 className="h-4 w-4" />
                            )}
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {letter.letter_video ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleVideoPreview(letter.letter_video)}
                          >
                            <Video className="h-4 w-4" />
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            letter.isActive
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {letter.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleExpand(letter._id)}
                            title="Expand words"
                          >
                            {expandedLetter === letter._id ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEditDialog(letter)}
                            title="Edit letter"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDuplicate(letter)}
                            title="Duplicate letter"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteClick(letter)}
                            title="Delete letter"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Expanded word list */}
                    {expandedLetter === letter._id && letter.words.length > 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="bg-muted/30 p-4">
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm mb-3">Words for "{letter.letter}"</h4>
                            <div className="grid gap-3">
                              {letter.words.map((word, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-4 p-3 bg-background rounded-lg border"
                                >
                                  <span className="text-muted-foreground text-sm w-6">{idx + 1}.</span>

                                  {/* Word image */}
                                  <div className="w-12 h-12 rounded-md overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                                    {word.image ? (
                                      <img
                                        src={word.image}
                                        alt={word.word}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <ImageIcon className="h-5 w-5 text-muted-foreground" />
                                    )}
                                  </div>

                                  {/* Word text */}
                                  <span className="font-medium flex-1">{word.word}</span>

                                  {/* Word audio */}
                                  {word.audio ? (
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handlePlayAudio(word.audio, `word-${letter._id}-${idx}`)}
                                    >
                                      {playingAudio === `word-${letter._id}-${idx}` ? (
                                        <Pause className="h-4 w-4 text-primary" />
                                      ) : (
                                        <Music className="h-4 w-4" />
                                      )}
                                    </Button>
                                  ) : (
                                    <span className="w-10" />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Letter Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Letter' : 'Add New Letter'}</DialogTitle>
            <DialogDescription>
              {isEditing
                ? 'Update the letter details and associated words'
                : 'Create a new letter with sound, video, and words'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Letter input */}
            <div className="space-y-2">
              <Label htmlFor="letter">Letter *</Label>
              <Input
                id="letter"
                value={formData.letter}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  letter: e.target.value.slice(0, 1).toUpperCase()
                }))}
                placeholder="A"
                maxLength={1}
                className="text-2xl font-bold w-20 text-center"
                required
                disabled={isEditing}
              />
              {isEditing && (
                <p className="text-xs text-muted-foreground">Letter cannot be changed after creation</p>
              )}
            </div>

            {/* Letter sound */}
            <FileUpload
              label="Letter Sound (Audio)"
              value={formData.letter_sound}
              onChange={(base64) => setFormData(prev => ({ ...prev, letter_sound: base64 }))}
              accept="audio/*"
              id="letter-sound"
            />

            {/* Letter video */}
            <div className="space-y-2">
              <Label htmlFor="letter-video">Letter Video</Label>
              <div className="flex items-center gap-2">
                <Input
                  ref={videoInputRef}
                  id="letter-video"
                  type="file"
                  accept="video/*"
                  onChange={handleVideoChange}
                  className="hidden"
                />
                {!formData.letter_video ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => videoInputRef.current?.click()}
                    className="w-full"
                  >
                    <Video className="mr-2 h-4 w-4" />
                    Choose Video
                  </Button>
                ) : (
                  <div className="w-full space-y-2">
                    <div className="flex items-center gap-2 p-3 border rounded-md bg-muted/50">
                      <Video className="h-5 w-5 text-muted-foreground" />
                      <span className="flex-1 text-sm">Video uploaded</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setFormData(prev => ({ ...prev, letter_video: '' }))}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    {formData.letter_video && !formData.letter_video.startsWith('data:') && (
                      <video
                        src={formData.letter_video}
                        controls
                        className="w-full rounded-md max-h-48"
                      />
                    )}
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Max file size: 50MB. Accepted formats: MP4, WebM, MOV
              </p>
            </div>

            {/* Active status */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>

            {/* Words section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Words</Label>
                <Button type="button" variant="outline" size="sm" onClick={handleAddWord}>
                  <Plus className="mr-1 h-3 w-3" />
                  Add Word
                </Button>
              </div>

              <div className="space-y-4">
                {formData.words.map((word, index) => (
                  <div key={index} className="p-4 border rounded-lg space-y-3 bg-muted/30">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Word {index + 1}</span>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleMoveWord(index, 'up')}
                          disabled={index === 0}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleMoveWord(index, 'down')}
                          disabled={index === formData.words.length - 1}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        {formData.words.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveWord(index)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Word Text</Label>
                      <Input
                        value={word.word}
                        onChange={(e) => handleWordChange(index, 'word', e.target.value)}
                        placeholder="e.g., Apple"
                      />
                    </div>

                    <FileUpload
                      label="Word Image"
                      value={word.image}
                      onChange={(base64) => handleWordChange(index, 'image', base64)}
                      accept="image/*"
                      id={`word-image-${index}`}
                    />

                    <FileUpload
                      label="Word Audio"
                      value={word.audio}
                      onChange={(base64) => handleWordChange(index, 'audio', base64)}
                      accept="audio/*"
                      id={`word-audio-${index}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Games section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-5 w-5" />
                <Label className="text-base font-semibold">Course Games</Label>
              </div>
              <p className="text-sm text-muted-foreground">
                Select games that will be available as part of this letter's course content.
              </p>
              <GameSelector
                selectedGameIds={formData.games}
                onChange={(gameIds) => setFormData(prev => ({ ...prev, games: gameIds }))}
              />
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={handleCloseDialog} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : (isEditing ? 'Update Letter' : 'Create Letter')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Letter</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete letter "{letterToDelete?.letter}"? This will also remove all associated words. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Video Preview Dialog */}
      <Dialog open={videoPreviewOpen} onOpenChange={setVideoPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Video Preview</DialogTitle>
          </DialogHeader>
          <div className="aspect-video">
            <video
              src={videoPreviewUrl}
              controls
              autoPlay
              className="w-full h-full rounded-md"
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Add Dialog */}
      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bulk Add Letters</DialogTitle>
            <DialogDescription>
              Select multiple letters to create at once. Letters already in the system are disabled.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Select/Deselect All */}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={selectAllLetters}
                disabled={isBulkSubmitting}
              >
                Select All Available
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={deselectAllLetters}
                disabled={isBulkSubmitting}
              >
                Deselect All
              </Button>
              <span className="text-sm text-muted-foreground ml-auto self-center">
                {selectedLetters.size} selected
              </span>
            </div>

            {/* Letter Grid */}
            <div className="grid grid-cols-9 gap-2">
              {ALPHABET.map((letter) => {
                const exists = existingLettersSet.has(letter);
                const isSelected = selectedLetters.has(letter);

                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={exists || isBulkSubmitting}
                    onClick={() => toggleLetterSelection(letter)}
                    className={`
                      relative h-12 w-12 rounded-lg border-2 font-bold text-lg
                      transition-all duration-150
                      ${exists
                        ? 'bg-muted text-muted-foreground border-muted cursor-not-allowed opacity-50'
                        : isSelected
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-foreground border-border hover:border-primary hover:bg-primary/10'
                      }
                    `}
                  >
                    {letter}
                    {isSelected && !exists && (
                      <Check className="absolute -top-1 -right-1 h-4 w-4 bg-primary text-primary-foreground rounded-full p-0.5" />
                    )}
                    {exists && (
                      <span className="absolute -top-1 -right-1 h-4 w-4 bg-muted-foreground text-background rounded-full text-xs flex items-center justify-center">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Progress indicator */}
            {isBulkSubmitting && (
              <div className="space-y-2">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${(bulkProgress.current / bulkProgress.total) * 100}%` }}
                  />
                </div>
                <p className="text-sm text-center text-muted-foreground">
                  Creating letter {bulkProgress.current} of {bulkProgress.total}...
                </p>
              </div>
            )}

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseBulkDialog}
                disabled={isBulkSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleBulkSubmit}
                disabled={isBulkSubmitting || selectedLetters.size === 0}
              >
                {isBulkSubmitting
                  ? `Creating ${bulkProgress.current}/${bulkProgress.total}...`
                  : `Create ${selectedLetters.size} Letter${selectedLetters.size !== 1 ? 's' : ''}`
                }
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
