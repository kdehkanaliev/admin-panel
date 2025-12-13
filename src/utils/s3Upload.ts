import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

// Lazy initialization of S3 client to avoid errors during module load
let s3Client: S3Client | null = null;

const getS3Client = (): S3Client => {
  if (!s3Client) {
    const region = import.meta.env.VITE_AWS_REGION;
    const accessKeyId = import.meta.env.VITE_AWS_ACCESS_KEY_ID;
    const secretAccessKey = import.meta.env.VITE_AWS_SECRET_ACCESS_KEY;

    if (!region || !accessKeyId || !secretAccessKey) {
      throw new Error(
        'AWS credentials are not configured. Please check your environment variables.'
      );
    }

    s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }
  return s3Client;
};

const getBucketName = (): string => {
  const bucketName = import.meta.env.VITE_AWS_S3_BUCKET_NAME;
  if (!bucketName) {
    throw new Error('AWS S3 bucket name is not configured.');
  }
  return bucketName;
};

export interface S3UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface S3UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export const uploadVideoToS3 = async (
  file: File,
  onProgress?: (progress: S3UploadProgress) => void
): Promise<S3UploadResult> => {
  try {
    // Validate file type
    if (!file.type.startsWith('video/')) {
      return {
        success: false,
        error: 'File must be a video',
      };
    }

    // Get S3 client and bucket name
    const client = getS3Client();
    const bucketName = getBucketName();
    const region = import.meta.env.VITE_AWS_REGION;

    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(7);
    const extension = file.name.split('.').pop();
    const fileName = `videos/${timestamp}-${randomString}.${extension}`;

    // Upload to S3
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileName,
      Body: file,
      ContentType: file.type,
    });

    await client.send(command);

    // Construct the public URL
    const url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`;

    // Simulate progress for better UX
    if (onProgress) {
      onProgress({ loaded: file.size, total: file.size, percentage: 100 });
    }

    return {
      success: true,
      url,
    };
  } catch (error) {
    console.error('S3 upload error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload video to S3',
    };
  }
};

export const uploadImageToS3 = async (
  file: File,
  onProgress?: (progress: S3UploadProgress) => void
): Promise<S3UploadResult> => {
  try {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      return {
        success: false,
        error: 'File must be an image',
      };
    }

    // Get S3 client and bucket name
    const client = getS3Client();
    const bucketName = getBucketName();
    const region = import.meta.env.VITE_AWS_REGION;

    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(7);
    const extension = file.name.split('.').pop();
    const fileName = `images/${timestamp}-${randomString}.${extension}`;

    // Upload to S3
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileName,
      Body: file,
      ContentType: file.type,
    });

    await client.send(command);

    // Construct the public URL
    const url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`;

    // Simulate progress for better UX
    if (onProgress) {
      onProgress({ loaded: file.size, total: file.size, percentage: 100 });
    }

    return {
      success: true,
      url,
    };
  } catch (error) {
    console.error('S3 upload error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload image to S3',
    };
  }
};

export const isVideoFile = (file: File): boolean => {
  return file.type.startsWith('video/');
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};
