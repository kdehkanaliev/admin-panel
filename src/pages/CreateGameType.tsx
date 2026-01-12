import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Checkbox } from '../components/ui/checkbox';
import { convertFileToBase64 } from '../utils/fileUpload';

export default function CreateGameType() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }

    setImageFile(file);

    // Create preview URL
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);

    // Convert to base64
    try {
      const result = await convertFileToBase64(file);
      if (result.success && result.data) {
        setImageBase64(result.data);
      } else {
        setError(result.error || 'Failed to process image file');
      }
    } catch (err) {
      setError('Failed to process image file');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!name.trim()) {
      setError('Game type name is required');
      return;
    }

    if (name.trim().length < 2) {
      setError('Game type name must be at least 2 characters');
      return;
    }

    if (!identifier.trim()) {
      setError('Identifier is required');
      return;
    }

    // Validate identifier format (lowercase letters and underscores only)
    if (!/^[a-z_]+$/.test(identifier)) {
      setError('Identifier must contain only lowercase letters and underscores');
      return;
    }

    if (!imageBase64) {
      setError('Cover image is required');
      return;
    }

    try {
      setIsSubmitting(true);

      const gameTypeData = {
        name: name.trim(),
        identifier: identifier.trim(),
        coverImage: imageBase64,
        isActive,
        ...(description.trim() && { description: description.trim() }),
      };

      await api.gameTypes.create(gameTypeData);
      navigate('/game-types');
    } catch (err: any) {
      setError(err.message || 'Failed to create game type');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto py-6 max-w-2xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Create New Game Type</h1>
        <Button variant="outline" onClick={() => navigate('/game-types')}>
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
          <CardTitle>Game Type Details</CardTitle>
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
                placeholder="e.g., Match Card, Word Builder"
                required
                minLength={2}
              />
              <p className="text-sm text-gray-500">Display name for the game type (minimum 2 characters)</p>
            </div>

            {/* Identifier */}
            <div className="space-y-2">
              <Label htmlFor="identifier">
                Identifier <span className="text-red-500">*</span>
              </Label>
              <Input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value.toLowerCase())}
                placeholder="e.g., match_card, word_builder"
                required
                pattern="^[a-z_]+$"
              />
              <p className="text-sm text-gray-500">
                Unique identifier using lowercase letters and underscores only (e.g., match_card)
              </p>
            </div>

            {/* Cover Image Upload */}
            <div className="space-y-2">
              <Label htmlFor="coverImage">
                Cover Image <span className="text-red-500">*</span>
              </Label>
              <Input
                id="coverImage"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                required
              />
              {imageFile && (
                <p className="text-sm text-green-600">
                  Selected: {imageFile.name}
                </p>
              )}
              {imagePreview && (
                <div className="mt-2">
                  <img
                    src={imagePreview}
                    alt="Cover preview"
                    className="w-32 h-32 object-cover rounded border-2 border-gray-300"
                  />
                </div>
              )}
              <p className="text-sm text-gray-500">
                Upload an image file for the game type cover
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">
                Description <span className="text-gray-400">(Optional)</span>
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Match pairs of cards to find matching items"
                rows={3}
              />
              <p className="text-sm text-gray-500">
                Brief description of what this game type involves
              </p>
            </div>

            {/* Is Active */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isActive"
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(checked === true)}
              />
              <Label
                htmlFor="isActive"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Active
              </Label>
              <p className="text-sm text-gray-500 ml-2">
                (Game type will be visible to users)
              </p>
            </div>

            {/* Preview */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold mb-4">Preview</h3>
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-24 h-24 object-cover rounded border-2 border-gray-300"
                  />
                ) : (
                  <div className="w-24 h-24 bg-gray-200 rounded border-2 border-gray-300 flex items-center justify-center">
                    <span className="text-gray-400 text-xs">No image</span>
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-medium text-lg">{name || 'Game Type Name'}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    <code className="bg-white px-2 py-1 rounded">
                      {identifier || 'identifier'}
                    </code>
                  </p>
                  {description && (
                    <p className="text-sm text-gray-600 mt-2">
                      {description}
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
                onClick={() => navigate('/game-types')}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Create Game Type'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
