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
