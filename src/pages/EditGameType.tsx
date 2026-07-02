import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, type GameType } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Checkbox } from '../components/ui/checkbox';
import { convertFileToBase64 } from '../utils/fileUpload';

export default function EditGameType() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [gameType, setGameType] = useState<GameType | null>(null);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [existingAudioUrl, setExistingAudioUrl] = useState<string | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);

  useEffect(() => {
    if (id) {
      loadGameType(id);
    }
  }, [id]);

  const loadGameType = async (gameTypeId: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.gameTypes.getById(gameTypeId);
      setGameType(data);
      setName(data.name);
      setIdentifier(data.identifier);
      setDescription(data.description || '');
      setIsActive(data.isActive);
      setExistingImageUrl(data.coverImage);
      setImagePreview(data.coverImage);
      setExistingAudioUrl(data.audio || null);
    } catch (err: any) {
      setError(err.message || 'Failed to load game type');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
      setError('Please select a valid audio file');
      return;
    }

    setAudioFile(file);
  };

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

    if (gameType?.isDynamic) {
      setImageBase64(null);
      return;
    }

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

    if (!id) {
      setError('Game type ID is missing');
      return;
    }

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

    try {
      setIsSubmitting(true);

      if (gameType?.isDynamic) {
        if (imageFile) {
          await api.gameTypes.updateCoverImage(id, imageFile);
        }

        if (gameType.identifier === 'car_game' && audioFile) {
          await api.gameTypes.updateCarGameAudio(audioFile);
        }

        navigate('/game-types');
        return;
      }

      const gameTypeData: any = {
        name: name.trim(),
        identifier: identifier.trim(),
        isActive,
        ...(description.trim() && { description: description.trim() }),
      };

      // Only include coverImage if a new file was uploaded
      if (imageBase64) {
        gameTypeData.coverImage = imageBase64;
      }

      await api.gameTypes.update(id, gameTypeData);
      navigate('/game-types');
    } catch (err: any) {
      setError(err.message || 'Failed to update game type');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading game type...</div>
      </div>
    );
  }

  if (!gameType) {
    return (
      <div className="container mx-auto py-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Game type not found
        </div>
        <Button className="mt-4" onClick={() => navigate('/game-types')}>
          Back to Game Types
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 max-w-5xl space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Edit Game Type</h1>
        <Button variant="outline" onClick={() => navigate('/game-types')}>
          Cancel
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {gameType.isDynamic && (
        <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded mb-6">
          This game type is served dynamically by the backend. You can update its assets here.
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
                disabled={gameType.isDynamic}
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
                disabled={gameType.isDynamic}
              />
              <p className="text-sm text-gray-500">
                Unique identifier using lowercase letters and underscores only (e.g., match_card)
              </p>
            </div>

            {/* Existing Cover Image */}
            {existingImageUrl && !imageFile && (
              <div className="space-y-2">
                <Label>Current Cover Image</Label>
                <div className="flex items-center gap-2">
                  <img
                    src={existingImageUrl}
                    alt="Current cover"
                    className="w-32 h-32 object-cover rounded border-2 border-gray-300"
                  />
                  <span className="text-sm text-gray-500">
                    Upload a new file to replace
                  </span>
                </div>
              </div>
            )}

            {/* Cover Image Upload */}
            <div className="space-y-2">
              <Label htmlFor="coverImage">
                Cover Image <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="coverImage"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />
              {imageFile && (
                <p className="text-sm text-green-600">
                  New file selected: {imageFile.name}
                </p>
              )}
              {imagePreview && imageFile && (
                <div className="mt-2">
                  <img
                    src={imagePreview}
                    alt="New cover preview"
                    className="w-32 h-32 object-cover rounded border-2 border-gray-300"
                  />
                </div>
              )}
              <p className="text-sm text-gray-500">
                {gameType.isDynamic
                  ? 'Upload a new image file to replace the dynamic game type cover'
                  : existingImageUrl
                  ? 'Upload a new image file to replace the existing cover'
                  : 'Upload an image file for the game type cover'}
              </p>
            </div>

            {gameType.identifier === 'car_game' && (
              <div className="space-y-2">
                <Label htmlFor="carAudio">
                  Car Sound Audio <span className="text-gray-400">(Optional)</span>
                </Label>
                {existingAudioUrl && !audioFile && (
                  <div className="rounded-md border p-3">
                    <audio controls src={existingAudioUrl} className="w-full" />
                  </div>
                )}
                <Input
                  id="carAudio"
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioChange}
                />
                {audioFile && (
                  <p className="text-sm text-green-600">
                    New audio selected: {audioFile.name}
                  </p>
                )}
                <p className="text-sm text-gray-500">
                  Upload the engine or driving sound used by the Car Game.
                </p>
              </div>
            )}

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
                disabled={gameType.isDynamic}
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
                disabled={gameType.isDynamic}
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
                  {imageFile && (
                    <p className="text-sm text-green-600 mt-2">
                      New image: {imageFile.name}
                    </p>
                  )}
                  {!imageFile && existingImageUrl && (
                    <p className="text-sm text-gray-600 mt-2">
                      Image: Existing file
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
                {isSubmitting
                  ? 'Updating...'
                  : gameType.isDynamic
                  ? 'Update Cover Image'
                  : 'Update Game Type'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
