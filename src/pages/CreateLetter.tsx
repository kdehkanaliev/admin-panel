import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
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

export const CreateLetter: React.FC = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [letter, setLetter] = useState('');
  const [letterSound, setLetterSound] = useState('');
  const [letterVideo, setLetterVideo] = useState('');
  const [letterVideoStartSecond, setLetterVideoStartSecond] = useState<number | ''>('');
  const [letterVideoEndSecond, setLetterVideoEndSecond] = useState<number | ''>('');
  const [words, setWords] = useState<WordFormData[]>([{ ...emptyWord }]);
  const [isActive, setIsActive] = useState(true);
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);

  // Video file input ref
  const videoInputRef = useRef<HTMLInputElement>(null);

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
    };
    reader.readAsDataURL(file);
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!letter || letter.length !== 1) {
      setError('Letter must be a single character');
      return;
    }

    // Filter out empty words
    const validWords = words.filter(w => w.word.trim() !== '');

    try {
      setIsSubmitting(true);

      const submitData = {
        letter: letter.toUpperCase(),
        letter_sound: letterSound,
        letter_video: letterVideo,
        words: validWords,
        games: selectedGameIds,
        isActive: isActive,
        // Video crop params (processed by backend)
        ...(letterVideoStartSecond !== '' && letterVideoStartSecond > 0 && {
          letter_video_start_second: letterVideoStartSecond,
        }),
        ...(letterVideoEndSecond !== '' && letterVideoEndSecond > 0 && {
          letter_video_end_second: letterVideoEndSecond,
        }),
      };

      await api.letters.create(submitData as Parameters<typeof api.letters.create>[0]);
      navigate('/letters');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to create letter');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/letters')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create New Letter</h1>
          <p className="text-muted-foreground">Add a new letter with sound, video, words, and games</p>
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
            {/* Letter input */}
            <div className="space-y-2">
              <Label htmlFor="letter">Letter *</Label>
              <Input
                id="letter"
                value={letter}
                onChange={(e) => setLetter(e.target.value.slice(0, 1).toUpperCase())}
                placeholder="A"
                maxLength={1}
                className="text-2xl font-bold w-20 text-center"
                required
              />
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
                              value={letterVideoStartSecond}
                              onChange={(e) => setLetterVideoStartSecond(e.target.value ? parseFloat(e.target.value) : '')}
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
                              value={letterVideoEndSecond}
                              onChange={(e) => setLetterVideoEndSecond(e.target.value ? parseFloat(e.target.value) : '')}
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
                Creating...
              </>
            ) : (
              'Create Letter'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};
