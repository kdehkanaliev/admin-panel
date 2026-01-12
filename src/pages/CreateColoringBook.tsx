import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select } from '../components/ui/select';
import { convertFileToBase64 } from '../utils/fileUpload';

const THEMES = [
  'animals',
  'nature',
  'objects',
  'vehicles',
  'food',
  'people',
  'buildings',
  'toys',
  'other',
];

export default function CreateColoringBook() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [theme, setTheme] = useState<string>('animals');
  const [svgFile, setSvgFile] = useState<File | null>(null);
  const [svgBase64, setSvgBase64] = useState<string | null>(null);
  const [svgPreview, setSvgPreview] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailBase64, setThumbnailBase64] = useState<string | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);

  const handleSvgChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.includes('svg')) {
      setError('Please select a valid SVG file');
      return;
    }

    setSvgFile(file);

    // Convert to base64
    try {
      const result = await convertFileToBase64(file);
      if (result.success && result.data) {
        setSvgBase64(result.data);
        setSvgPreview(URL.createObjectURL(file));
      } else {
        setError(result.error || 'Failed to process SVG file');
      }
    } catch (err) {
      setError('Failed to process SVG file');
    }
  };

  const handleThumbnailChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }

    setThumbnailFile(file);

    // Convert to base64
    try {
      const result = await convertFileToBase64(file);
      if (result.success && result.data) {
        setThumbnailBase64(result.data);
        setThumbnailPreview(URL.createObjectURL(file));
      } else {
        setError(result.error || 'Failed to process thumbnail file');
      }
    } catch (err) {
      setError('Failed to process thumbnail file');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }

    if (!svgBase64) {
      setError('SVG image is required');
      return;
    }

    if (!theme) {
      setError('Theme is required');
      return;
    }

    try {
      setIsSubmitting(true);

      const bookData: any = {
        name: name.trim(),
        svgImage: svgBase64,
        theme: theme,
      };

      if (thumbnailBase64) {
        bookData.thumbnail = thumbnailBase64;
      }

      if (audioBase64) {
        bookData.finalResultAudio = audioBase64;
      }

      await api.coloringBooks.create(bookData);
      navigate('/coloring-books');
    } catch (err: any) {
      setError(err.message || 'Failed to create coloring book');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto py-6 max-w-3xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Create New Coloring Book</h1>
        <Button variant="outline" onClick={() => navigate('/coloring-books')}>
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
          <CardTitle>Coloring Book Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Lion, Tree, Car"
                required
                minLength={2}
              />
              <p className="text-sm text-gray-500">Minimum 2 characters</p>
            </div>

            {/* Theme */}
            <div className="space-y-2">
              <Label htmlFor="theme">
                Theme <span className="text-red-500">*</span>
              </Label>
              <Select id="theme" value={theme} onChange={(e) => setTheme(e.target.value)} required>
                {THEMES.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </Select>
              <p className="text-sm text-gray-500">
                Category for organizing coloring books
              </p>
            </div>

            {/* SVG Image */}
            <div className="space-y-2">
              <Label htmlFor="svgImage">
                SVG Image <span className="text-red-500">*</span>
              </Label>
              <Input
                id="svgImage"
                type="file"
                accept=".svg,image/svg+xml"
                onChange={handleSvgChange}
                required
              />
              {svgFile && (
                <p className="text-sm text-green-600">
                  Selected: {svgFile.name}
                </p>
              )}
              <p className="text-sm text-gray-500">
                Upload SVG file with defined regions/paths for coloring
              </p>
              {svgPreview && (
                <div className="border-2 border-gray-300 rounded p-4 bg-white mt-2">
                  <p className="text-sm font-medium mb-2">Preview:</p>
                  <img
                    src={svgPreview}
                    alt="SVG preview"
                    className="max-w-full h-auto max-h-64 mx-auto"
                  />
                </div>
              )}
            </div>

            {/* Thumbnail */}
            <div className="space-y-2">
              <Label htmlFor="thumbnail">
                Thumbnail <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="thumbnail"
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
              />
              {thumbnailFile && (
                <p className="text-sm text-green-600">
                  Selected: {thumbnailFile.name}
                </p>
              )}
              <p className="text-sm text-gray-500">
                Upload a preview thumbnail (PNG, JPEG, etc.)
              </p>
              {thumbnailPreview && (
                <div className="border-2 border-gray-300 rounded p-2 bg-white mt-2 inline-block">
                  <img
                    src={thumbnailPreview}
                    alt="Thumbnail preview"
                    className="w-32 h-32 object-cover rounded"
                  />
                </div>
              )}
            </div>

            {/* Final Result Audio */}
            <div className="space-y-2">
              <Label htmlFor="audio">
                Completion Audio <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="audio"
                type="file"
                accept="audio/*"
                onChange={handleAudioChange}
              />
              {audioFile && (
                <p className="text-sm text-green-600">
                  Selected: {audioFile.name}
                </p>
              )}
              <p className="text-sm text-gray-500">
                Audio that plays when the user completes coloring
              </p>
            </div>

            {/* Preview */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold mb-4">Preview</h3>
              <div className="space-y-4 p-4 bg-gray-50 rounded">
                <div>
                  <p className="font-medium text-lg">{name || 'Coloring Book Name'}</p>
                  <p className="text-sm text-gray-600">
                    Theme: {theme.charAt(0).toUpperCase() + theme.slice(1)}
                  </p>
                </div>
                {svgPreview && (
                  <div className="border-2 border-gray-300 rounded bg-white p-4">
                    <img
                      src={svgPreview}
                      alt="SVG preview"
                      className="max-w-full h-auto max-h-48 mx-auto"
                    />
                  </div>
                )}
                <div className="flex gap-4 text-sm">
                  {thumbnailFile && (
                    <span className="text-green-600">✓ Thumbnail uploaded</span>
                  )}
                  {audioFile && (
                    <span className="text-green-600">✓ Audio uploaded</span>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/coloring-books')}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Create Coloring Book'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
