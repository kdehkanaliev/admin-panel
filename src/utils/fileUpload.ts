const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes

export interface FileUploadResult {
  success: boolean;
  data?: string;
  error?: string;
}

export const convertFileToBase64 = (file: File): Promise<FileUploadResult> => {
  return new Promise((resolve) => {
    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      resolve({
        success: false,
        error: `File size exceeds 5MB limit. Current size: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
      });
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result as string;
      resolve({
        success: true,
        data: result,
      });
    };

    reader.onerror = () => {
      resolve({
        success: false,
        error: 'Failed to read file',
      });
    };

    reader.readAsDataURL(file);
  });
};

export const isImageFile = (file: File): boolean => {
  return file.type.startsWith('image/');
};

export const isAudioFile = (file: File): boolean => {
  return file.type.startsWith('audio/');
};

export const validateFileType = (file: File, acceptedTypes: string[]): boolean => {
  return acceptedTypes.some(type => {
    if (type === 'image/*') return isImageFile(file);
    if (type === 'audio/*') return isAudioFile(file);
    return file.type === type;
  });
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Normalizes a base64 data URL to ensure it has the correct MIME type prefix.
 * - Images should start with 'data:image/'
 * - Audio should start with 'data:audio/'
 *
 * @param dataUrl - The base64 data URL to normalize
 * @param expectedType - 'image' or 'audio'
 * @returns The normalized data URL
 */
export const normalizeBase64DataUrl = (dataUrl: string, expectedType: 'image' | 'audio'): string => {
  if (!dataUrl) return dataUrl;

  // Already has correct prefix
  if (expectedType === 'image' && dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }
  if (expectedType === 'audio' && dataUrl.startsWith('data:audio/')) {
    return dataUrl;
  }

  // Extract the base64 content
  const base64Match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);

  if (base64Match) {
    const currentMimeType = base64Match[1];
    const base64Content = base64Match[2];

    // If it already has the expected type prefix, return as-is
    if (currentMimeType.startsWith(expectedType + '/')) {
      return dataUrl;
    }

    // Determine the correct MIME type
    let newMimeType: string;
    if (expectedType === 'image') {
      // Try to detect image type from current MIME or default to png
      if (currentMimeType.includes('jpeg') || currentMimeType.includes('jpg')) {
        newMimeType = 'image/jpeg';
      } else if (currentMimeType.includes('png')) {
        newMimeType = 'image/png';
      } else if (currentMimeType.includes('gif')) {
        newMimeType = 'image/gif';
      } else if (currentMimeType.includes('webp')) {
        newMimeType = 'image/webp';
      } else if (currentMimeType.includes('svg')) {
        newMimeType = 'image/svg+xml';
      } else {
        // Default to png for unknown image types
        newMimeType = 'image/png';
      }
    } else {
      // Audio type
      if (currentMimeType.includes('mp3') || currentMimeType.includes('mpeg')) {
        newMimeType = 'audio/mpeg';
      } else if (currentMimeType.includes('wav')) {
        newMimeType = 'audio/wav';
      } else if (currentMimeType.includes('ogg')) {
        newMimeType = 'audio/ogg';
      } else if (currentMimeType.includes('webm')) {
        newMimeType = 'audio/webm';
      } else if (currentMimeType.includes('m4a') || currentMimeType.includes('mp4')) {
        newMimeType = 'audio/mp4';
      } else {
        // Default to mpeg for unknown audio types
        newMimeType = 'audio/mpeg';
      }
    }

    return `data:${newMimeType};base64,${base64Content}`;
  }

  // If no valid data URL pattern found, return as-is
  return dataUrl;
};

/**
 * Validates that a base64 data URL has the expected type prefix
 */
export const isValidBase64Type = (dataUrl: string, expectedType: 'image' | 'audio'): boolean => {
  if (!dataUrl) return false;
  return dataUrl.startsWith(`data:${expectedType}/`);
};
