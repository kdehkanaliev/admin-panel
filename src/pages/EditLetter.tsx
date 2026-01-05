import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FileUpload } from '@/components/FileUpload';
import { GameSelector } from '@/components/GameSelector';
import {
  ArrowLeft,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  X,
  Video,
  Loader2,
  Scissors,
} from 'lucide-react';

interface WordFormData {
  word: string;
  image: string;
  audio: string;
}

const emptyWord: WordFormData = { word: '', image: '', audio: '' };

export const EditLetter: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [letter, setLetter] = useState('');
  const [letterSound, setLetterSound] = useState('');
  const [letterVideo, setLetterVideo] = useState('');
  // Crop for new video upload
  const [letterVideoStartSecond, setLetterVideoStartSecond] = useState<number | ''>('');
  const [letterVideoEndSecond, setLetterVideoEndSecond] = useState<number | ''>('');
  // Crop for existing video
  const [existingVideoStartSecond, setExistingVideoStartSecond] = useState<number | ''>('');
  const [existingVideoEndSecond, setExistingVideoEndSecond] = useState<number | ''>('');
  const [isNewVideo, setIsNewVideo] = useState(false);
  const [words, setWords] = useState<WordFormData[]>([{ ...emptyWord }]);
  const [isActive, setIsActive] = useState(true);
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);

  console.log("selectedGameIds: ", selectedGameIds)

  // Video file input ref
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) {
      loadLetter(id);
    }
  }, [id]);

  const loadLetter = async (letterId: string) => {
    try {
      setIsLoading(true);
      setError('');
      const data = await api.letters.getById(letterId);

      setLetter(data.letter);
      setLetterSound(data.letter_sound || '');
      setLetterVideo(data.letter_video || '');
      // Load existing video trim values
      if (data.letter_video_start_second !== undefined && data.letter_video_start_second > 0) {
        setExistingVideoStartSecond(data.letter_video_start_second);
      }
      if (data.letter_video_end_second !== undefined && data.letter_video_end_second > 0) {
        setExistingVideoEndSecond(data.letter_video_end_second);
      }
      setWords(data.words.length > 0 ? data.words.map(w => ({ ...w })) : [{ ...emptyWord }]);
      setIsActive(data.isActive);
      // Debug: see raw games data
      console.log("Raw data.games:", JSON.stringify(data.games, null, 2));
      // Handle different formats: string IDs, {$oid: "..."}, or populated game objects
      const gameIds = (data.games || []).map((g: any) => {
        if (typeof g === 'string') return g;
        if (g?.$oid) return g.$oid;
        if (typeof g?.id === 'string') return g.id;  // API returns 'id' not '_id'
        if (typeof g?._id === 'string') return g._id;
        if (g?._id?.$oid) return g._id.$oid;
        return null;
      }).filter((id): id is string => typeof id === 'string');
      console.log("Extracted gameIds:", gameIds);
      setSelectedGameIds(gameIds);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load letter');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Word management
  const handleAddWord = () => {
    setWords(prev => [...prev, { ...emptyWord }]);
  };

  const handleRemoveWord = (index: number) => {
    setWords(prev => prev.filter((_, i) => i !== index));
  };

  const handleWordChange = (index: number, field: keyof WordFormData, value: string) => {
    setWords(prev => prev.map((word, i) =>
      i === index ? { ...word, [field]: value } : word
    ));
  };

  const handleMoveWord = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= words.length) return;

    setWords(prev => {
      const newWords = [...prev];
      [newWords[index], newWords[newIndex]] = [newWords[newIndex], newWords[index]];
      return newWords;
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
      setLetterVideo(reader.result as string);
      setIsNewVideo(true);
      // Reset crop values when new video is uploaded
      setLetterVideoStartSecond('');
      setLetterVideoEndSecond('');
    };
    reader.readAsDataURL(file);
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Filter out empty words
    const validWords = words.filter(w => w.word.trim() !== '');

    try {
      setIsSubmitting(true);

      const submitData: Record<string, any> = {
        letter: letter.toUpperCase(),
        letter_sound: letterSound,
        letter_video: letterVideo,
        words: validWords,
        games: selectedGameIds,
        isActive: isActive,
      };

      // Add video crop params
      if (isNewVideo) {
        // Crop for new video upload
        if (letterVideoStartSecond !== '' && letterVideoStartSecond > 0) {
          submitData.letter_video_start_second = letterVideoStartSecond;
        }
        if (letterVideoEndSecond !== '' && letterVideoEndSecond > 0) {
          submitData.letter_video_end_second = letterVideoEndSecond;
        }
      } else if (letterVideo) {
        // Crop for existing video
        if (existingVideoStartSecond !== '' && existingVideoStartSecond > 0) {
          submitData.letter_video_start_second = existingVideoStartSecond;
        }
        if (existingVideoEndSecond !== '' && existingVideoEndSecond > 0) {
          submitData.letter_video_end_second = existingVideoEndSecond;
        }
      }

      await api.letters.update(id!, submitData);
      navigate('/letters');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to update letter');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/letters')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Edit Letter "{letter}"</h1>
          <p className="text-muted-foreground">Update letter details, words, and associated games</p>
        </div>
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>Letter Information</CardTitle>
            <CardDescription>Basic letter details including sound and video</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Letter display (read-only) */}
            <div className="space-y-2">
              <Label>Letter</Label>
              <div className="text-4xl font-bold p-4 bg-muted rounded-md w-20 text-center">
                {letter}
              </div>
              <p className="text-xs text-muted-foreground">Letter cannot be changed after creation</p>
            </div>

            {/* Letter sound */}
            <FileUpload
              label="Letter Sound (Audio)"
              value={letterSound}
              onChange={setLetterSound}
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
                {!letterVideo ? (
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
                        onClick={() => setLetterVideo('')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    {letterVideo && (
                      <video
                        src={letterVideo}
                        controls
                        className="w-full rounded-md max-h-48"
                      />
                    )}
                    {/* Video Crop Settings */}
                    {letterVideo && (
                      <div className="p-3 border rounded-md bg-muted/30 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Scissors className="h-4 w-4" />
                          Video Trim Settings
                          {!isNewVideo && (
                            <span className="text-xs text-muted-foreground">(existing video)</span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <Label htmlFor="video-start" className="text-xs">
                              Trim from start (seconds)
                            </Label>
                            <Input
                              id="video-start"
                              type="number"
                              min="0"
                              step="0.1"
                              placeholder="0"
                              value={isNewVideo ? letterVideoStartSecond : existingVideoStartSecond}
                              onChange={(e) => {
                                const val = e.target.value ? parseFloat(e.target.value) : '';
                                if (isNewVideo) {
                                  setLetterVideoStartSecond(val);
                                } else {
                                  setExistingVideoStartSecond(val);
                                }
                              }}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor="video-end" className="text-xs">
                              Trim from end (seconds)
                            </Label>
                            <Input
                              id="video-end"
                              type="number"
                              min="0"
                              step="0.1"
                              placeholder="0"
                              value={isNewVideo ? letterVideoEndSecond : existingVideoEndSecond}
                              onChange={(e) => {
                                const val = e.target.value ? parseFloat(e.target.value) : '';
                                if (isNewVideo) {
                                  setLetterVideoEndSecond(val);
                                } else {
                                  setExistingVideoEndSecond(val);
                                }
                              }}
                            />
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Specify seconds to trim from the beginning and end of the video
                        </p>
                      </div>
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
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
          </CardContent>
        </Card>

        {/* Words Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Words</CardTitle>
                <CardDescription>Words associated with this letter</CardDescription>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleAddWord}>
                <Plus className="mr-1 h-3 w-3" />
                Add Word
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {words.map((word, index) => (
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
                        disabled={index === words.length - 1}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      {words.length > 1 && (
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
          </CardContent>
        </Card>

        {/* Games Selection */}
        <GameSelector
          selectedGameIds={selectedGameIds}
          onChange={setSelectedGameIds}
          defaultFilterType="write_letter"
        />

        {/* Action Buttons */}
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate('/letters')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              'Update Letter'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};
