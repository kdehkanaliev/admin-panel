import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, X, Image as ImageIcon, Music } from 'lucide-react';
import { convertFileToBase64, normalizeBase64DataUrl } from '@/utils/fileUpload';

interface FileUploadProps {
  label: string;
  value?: string;
  onChange: (base64: string) => void;
  accept?: string;
  id?: string;
  className?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  value,
  onChange,
  accept = 'image/*,audio/*',
  id,
  className = '',
}) => {
  const [error, setError] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setIsLoading(true);

    const result = await convertFileToBase64(file);

    if (result.success && result.data) {
      // Determine expected type based on file MIME type
      const expectedType: 'image' | 'audio' = file.type.startsWith('audio/') ? 'audio' : 'image';
      const normalizedData = normalizeBase64DataUrl(result.data, expectedType);
      onChange(normalizedData);
      setFileName(file.name);
    } else {
      setError(result.error || 'Failed to upload file');
    }

    setIsLoading(false);
  };

  const handleRemove = () => {
    onChange('');
    setFileName('');
    setError('');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const isImage = value?.startsWith('data:image/');
  const isAudio = value?.startsWith('data:audio/');

  return (
    <div className={`space-y-2 ${className}`}>
      <Label htmlFor={id}>{label}</Label>

      {!value ? (
        <div className="flex items-center gap-2">
          <Input
            ref={inputRef}
            id={id}
            type="file"
            accept={accept}
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => inputRef.current?.click()}
            disabled={isLoading}
            className="w-full"
          >
            <Upload className="mr-2 h-4 w-4" />
            {isLoading ? 'Uploading...' : 'Choose File'}
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2 p-3 border rounded-md bg-muted/50">
            <div className="flex-shrink-0">
              {isImage && <ImageIcon className="h-5 w-5 text-muted-foreground" />}
              {isAudio && <Music className="h-5 w-5 text-muted-foreground" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {fileName || 'File uploaded'}
              </p>
              {isImage && (
                <p className="text-xs text-muted-foreground">Image file</p>
              )}
              {isAudio && (
                <p className="text-xs text-muted-foreground">Audio file</p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleRemove}
              className="flex-shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {isImage && (
            <div className="rounded-md border overflow-hidden">
              <img
                src={value}
                alt="Preview"
                className="w-full h-32 object-cover"
              />
            </div>
          )}

          {isAudio && (
            <audio controls className="w-full">
              <source src={value} />
            </audio>
          )}
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <p className="text-xs text-muted-foreground">
        Max file size: 5MB. Accepted formats: {accept}
      </p>
    </div>
  );
};
