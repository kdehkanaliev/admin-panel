import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Volume2 } from 'lucide-react';
import { api, type Color } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { convertFileToBase64 } from '../utils/fileUpload';

export default function EditColor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [color, setColor] = useState<Color | null>(null);
  const [name, setName] = useState('');
  const [hexCode, setHexCode] = useState('#FF0000');
  const [existingAudioUrl, setExistingAudioUrl] = useState<string | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadColor(id);
    }
  }, [id]);

  const loadColor = async (colorId: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.colors.getById(colorId);
      setColor(data);
      setName(data.name);
      setHexCode(data.hexCode);
      setExistingAudioUrl(data.audio || null);
    } catch (err: any) {
      setError(err.message || 'Failed to load color');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAudioChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('audio/')) {
      setError('Please select a valid audio file');
      return;
    }

    setAudioFile(file);

    // Convert to base64
    try {
      const result = await convertFileToBase64(file);
      if (result.success && result.data) {
        setAudioBase64(result.data);
      } else {
        setError(result.error || 'Failed to process audio file');
      }
    } catch (err) {
      setError('Failed to process audio file');
    }
  };

  const playAudio = (audioUrl: string) => {
    const audio = new Audio(audioUrl);
    audio.play().catch(err => {
      console.error('Failed to play audio:', err);
      setError('Failed to play audio');
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!id) {
      setError('Color ID is missing');
      return;
    }

    // Validation
    if (!name.trim()) {
      setError('Color name is required');
      return;
    }

    if (name.trim().length < 2) {
      setError('Color name must be at least 2 characters');
      return;
    }

    if (!/^#[0-9A-Fa-f]{6}$/.test(hexCode)) {
      setError('Invalid hex code format. Must be in format #RRGGBB');
      return;
    }

    try {
      setIsSubmitting(true);

      const colorData: any = {
        name: name.trim(),
        hexCode: hexCode.toUpperCase(),
      };

      // Only include audio if a new file was uploaded
      if (audioBase64) {
        colorData.audio = audioBase64;
      }

      await api.colors.update(id, colorData);
      navigate('/colors');
    } catch (err: any) {
      setError(err.message || 'Failed to update color');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading color...</div>
      </div>
    );
  }

  if (!color) {
    return (
      <div className="container mx-auto py-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Color not found
        </div>
        <Button className="mt-4" onClick={() => navigate('/colors')}>
          Back to Colors
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 max-w-2xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Edit Color</h1>
        <Button variant="outline" onClick={() => navigate('/colors')}>
          Cancel
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Color Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Color Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Color Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Red, Blue, Dark Green"
                required
                minLength={2}
              />
              <p className="text-sm text-gray-500">Minimum 2 characters</p>
            </div>

            {/* Hex Code with Color Picker */}
            <div className="space-y-2">
              <Label htmlFor="hexCode">
                Hex Code <span className="text-red-500">*</span>
              </Label>
              <div className="flex gap-4 items-center">
                <div className="flex-1">
                  <Input
                    id="hexCode"
                    type="text"
                    value={hexCode}
                    onChange={(e) => setHexCode(e.target.value)}
                    placeholder="#FF0000"
                    required
                    pattern="^#[0-9A-Fa-f]{6}$"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={hexCode}
                    onChange={(e) => setHexCode(e.target.value)}
                    className="w-16 h-10 rounded border-2 border-gray-300 cursor-pointer"
                  />
                  <div
                    className="w-10 h-10 rounded border-2 border-gray-300"
                    style={{ backgroundColor: hexCode }}
                  />
                </div>
              </div>
              <p className="text-sm text-gray-500">
                Format: #RRGGBB (e.g., #FF0000 for red)
              </p>
            </div>

            {/* Existing Audio */}
            {existingAudioUrl && !audioFile && (
              <div className="space-y-2">
                <Label>Current Audio</Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => playAudio(existingAudioUrl)}
                  >
                    <Volume2 className="h-4 w-4 mr-2" />
                    Play Current Audio
                  </Button>
                  <span className="text-sm text-gray-500">
                    Upload a new file to replace
                  </span>
                </div>
              </div>
            )}

            {/* Audio Upload */}
            <div className="space-y-2">
              <Label htmlFor="audio">
                Audio Pronunciation <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="audio"
                type="file"
                accept="audio/*"
                onChange={handleAudioChange}
              />
              {audioFile && (
                <p className="text-sm text-green-600">
                  New file selected: {audioFile.name}
                </p>
              )}
              <p className="text-sm text-gray-500">
                {existingAudioUrl
                  ? 'Upload a new audio file to replace the existing one'
                  : 'Upload audio file for color name pronunciation'}
              </p>
            </div>

            {/* Preview */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold mb-4">Preview</h3>
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded">
                <div
                  className="w-20 h-20 rounded border-2 border-gray-300"
                  style={{ backgroundColor: hexCode }}
                />
                <div>
                  <p className="font-medium text-lg">{name || 'Color Name'}</p>
                  <p className="text-sm text-gray-600">
                    <code className="bg-white px-2 py-1 rounded">
                      {hexCode}
                    </code>
                  </p>
                  {audioFile && (
                    <p className="text-sm text-green-600 mt-1">
                      New audio: {audioFile.name}
                    </p>
                  )}
                  {!audioFile && existingAudioUrl && (
                    <p className="text-sm text-gray-600 mt-1">
                      Audio: Existing file
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/colors')}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Color'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
