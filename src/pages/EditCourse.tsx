import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type CourseVideo, type CourseTest } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { ArrowLeft, Plus, Trash2, Loader2, ClipboardList, Pencil, X, Check, Video, Eye, Scissors } from 'lucide-react';
import { VideoTestManager } from '@/components/VideoTestManager';
import { GameSelector } from '@/components/GameSelector';
import { TaskSelector } from '@/components/TaskSelector';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export const EditCourse: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    level: 1,
    difficulty: 'easy' as 'easy' | 'medium' | 'hard',
    order: 1,
    path: 1,
    duration: 0,
    introduction_text: '',
    isActive: true,
    thumbnail: '', // Existing URL
    title_text_image: '', // Existing URL
    background_image: '', // Existing URL
    introduction_video: '', // Existing URL
  });

  // File states (only set if user uploads new files)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [titleTextImageFile, setTitleTextImageFile] = useState<File | null>(null);
  const [backgroundImageFile, setBackgroundImageFile] = useState<File | null>(null);
  const [introVideoFile, setIntroVideoFile] = useState<File | null>(null);
  const [introVideoStartSecond, setIntroVideoStartSecond] = useState<number | ''>('');
  const [introVideoEndSecond, setIntroVideoEndSecond] = useState<number | ''>('');

  const [courseVideos, setCourseVideos] = useState<CourseVideo[]>([]);
  const [currentVideo, setCurrentVideo] = useState({
    title: '',
    description: '',
    videoFile: null as File | null,
    tests: [] as CourseTest[],
    words: [] as string[],
    startSecond: '' as number | '',
    endSecond: '' as number | '',
  });
  // Local state for inputs to prevent re-renders on every keystroke
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoDescInput, setVideoDescInput] = useState('');
  const [wordInput, setWordInput] = useState('');
  const titleDebounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const descDebounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  // Store crop values for new videos
  const [videoCropData, setVideoCropData] = useState<Array<{ startSecond: number | ''; endSecond: number | '' }>>([]);
  // 'current' means editing tests for currentVideo, number means editing for courseVideos[index]
  const [editingTestsForVideo, setEditingTestsForVideo] = useState<number | 'current' | null>(null);

  // State for editing existing videos
  const [editingVideoIndex, setEditingVideoIndex] = useState<number | null>(null);
  const [editingVideoData, setEditingVideoData] = useState({
    title: '',
    description: '',
    words: [] as NonNullable<CourseVideo['words']>,
    newVideoFile: null as File | null,
    cropStartSecond: '' as number | '',
    cropEndSecond: '' as number | '',
  });
  // Track replacement files for existing videos (keyed by original video_url)
  const [replacementVideoFiles, setReplacementVideoFiles] = useState<Map<string, File>>(new Map());
  // Track crop data for replacement videos (keyed by video_url)
  const [replacementVideoCropData, setReplacementVideoCropData] = useState<Map<string, { startSecond: number | ''; endSecond: number | '' }>>(new Map());
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [previewVideoIndex, setPreviewVideoIndex] = useState<number | null>(null);

  useEffect(() => {
    if (id) {
      loadCourse(id);
    }
  }, [id]);

  const loadCourse = async (courseId: string) => {
    try {
      setIsLoading(true);
      setError('');
      const course = await api.courses.getById(courseId);
      console.log(JSON.stringify(course))

      setFormData({
        title: course.title,
        description: course.description,
        level: course.level,
        difficulty: course.difficulty,
        order: course.order || 1,
        path: course.path || 1,
        thumbnail: course.thumbnail,
        title_text_image: course.title_text_image || '',
        background_image: (course as any).background_image || '',
        duration: course.duration,
        introduction_video: course.introduction_video,
        introduction_text: course.introduction_text || '',
        isActive: course.isActive,
      });

      // Check for different possible field names for videos
      const videosFromApi = course.course_videos || (course as any).videos || (course as any).courseVideos || [];

      // Ensure each video has a properly initialized tests and words arrays
      const normalizedVideos = videosFromApi.map((video: any) => ({
        title: video.title || '',
        description: video.description || '',
        video_url: video.video_url || video.videoUrl || video.url || '',
        tests: Array.isArray(video.tests) ? video.tests : [],
        words: Array.isArray(video.words) ? video.words : [],
      }));

      setCourseVideos(normalizedVideos);
      const gameIds = (course.games || []).map((game: any) => {
        if (typeof game === 'string') return game;
        return game._id || game.id;
      }).filter(Boolean);
      setSelectedGameIds(gameIds);

      // Extract task IDs - backend returns full task objects when populated
      const taskIds = (course.tasks || []).map((task: any) => {
        // If it's a string, it's already an ID
        if (typeof task === 'string') return task;
        // If it's an object, extract the ID
        return task._id || task.id;
      }).filter(Boolean);
      setSelectedTaskIds(taskIds);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load course');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Debounced handlers for video title and description
  const handleVideoTitleChange = (value: string) => {
    setVideoTitleInput(value);
    if (titleDebounceTimer.current) {
      clearTimeout(titleDebounceTimer.current);
    }
    titleDebounceTimer.current = setTimeout(() => {
      setCurrentVideo(prev => ({ ...prev, title: value }));
    }, 300);
  };

  const handleVideoDescChange = (value: string) => {
    setVideoDescInput(value);
    if (descDebounceTimer.current) {
      clearTimeout(descDebounceTimer.current);
    }
    descDebounceTimer.current = setTimeout(() => {
      setCurrentVideo(prev => ({ ...prev, description: value }));
    }, 300);
  };

  // Sync local input state when currentVideo is reset
  useEffect(() => {
    if (currentVideo.title === '' && videoTitleInput !== '') {
      setVideoTitleInput('');
    }
    if (currentVideo.description === '' && videoDescInput !== '') {
      setVideoDescInput('');
    }
  }, [currentVideo.title, currentVideo.description, videoTitleInput, videoDescInput]);

  // Memoize object URLs to prevent re-creation on every render
  const thumbnailPreviewUrl = useMemo(
    () => thumbnailFile ? URL.createObjectURL(thumbnailFile) : null,
    [thumbnailFile]
  );

  const titleTextImagePreviewUrl = useMemo(
    () => titleTextImageFile ? URL.createObjectURL(titleTextImageFile) : null,
    [titleTextImageFile]
  );

  const backgroundImagePreviewUrl = useMemo(
    () => backgroundImageFile ? URL.createObjectURL(backgroundImageFile) : null,
    [backgroundImageFile]
  );

  const introVideoPreviewUrl = useMemo(
    () => introVideoFile ? URL.createObjectURL(introVideoFile) : null,
    [introVideoFile]
  );

  const currentVideoPreviewUrl = useMemo(
    () => currentVideo.videoFile ? URL.createObjectURL(currentVideo.videoFile) : null,
    [currentVideo.videoFile]
  );

  const editingVideoPreviewUrl = useMemo(
    () => editingVideoData.newVideoFile ? URL.createObjectURL(editingVideoData.newVideoFile) : null,
    [editingVideoData.newVideoFile]
  );

  // Memoize preview video URL based on the video being previewed
  const previewDialogVideoUrl = useMemo(() => {
    if (previewVideoIndex === null || !courseVideos[previewVideoIndex]) return null;

    const video = courseVideos[previewVideoIndex];
    const isExistingVideo = video.video_url && video.video_url.startsWith('http');
    const hasReplacement = isExistingVideo && replacementVideoFiles.has(video.video_url);

    if (hasReplacement) {
      return URL.createObjectURL(replacementVideoFiles.get(video.video_url)!);
    } else if (!isExistingVideo) {
      const newVideoIndex = courseVideos
        .slice(0, previewVideoIndex)
        .filter(v => !v.video_url.startsWith('http')).length;
      if (videoFiles[newVideoIndex]) {
        return URL.createObjectURL(videoFiles[newVideoIndex]);
      }
    }
    return null;
  }, [previewVideoIndex, courseVideos, replacementVideoFiles, videoFiles]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
      if (titleTextImagePreviewUrl) URL.revokeObjectURL(titleTextImagePreviewUrl);
      if (backgroundImagePreviewUrl) URL.revokeObjectURL(backgroundImagePreviewUrl);
      if (introVideoPreviewUrl) URL.revokeObjectURL(introVideoPreviewUrl);
      if (currentVideoPreviewUrl) URL.revokeObjectURL(currentVideoPreviewUrl);
      if (editingVideoPreviewUrl) URL.revokeObjectURL(editingVideoPreviewUrl);
      if (previewDialogVideoUrl) URL.revokeObjectURL(previewDialogVideoUrl);
    };
  }, [thumbnailPreviewUrl, titleTextImagePreviewUrl, backgroundImagePreviewUrl, introVideoPreviewUrl, currentVideoPreviewUrl, editingVideoPreviewUrl, previewDialogVideoUrl]);

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    setThumbnailFile(file);
    setError('');
  };

  const handleTitleTextImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    setTitleTextImageFile(file);
    setError('');
  };

  const handleBackgroundImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    setBackgroundImageFile(file);
    setError('');
  };

  const handleIntroVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setError('Please select a video file');
      return;
    }

    setIntroVideoFile(file);
    setError('');
  };

  const handleCourseVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setError('Please select a video file');
      return;
    }

    setCurrentVideo(prev => ({ ...prev, videoFile: file }));
    setError('');
  };

  const handleAddCourseVideo = () => {
    if (!currentVideo.title || !currentVideo.videoFile) {
      setError('Please provide video title and select a video file');
      return;
    }

    // Store the file
    setVideoFiles([...videoFiles, currentVideo.videoFile]);

    // Store crop data for the new video
    setVideoCropData([...videoCropData, {
      startSecond: currentVideo.startSecond,
      endSecond: currentVideo.endSecond,
    }]);

    setCourseVideos([
      ...courseVideos,
      {
        title: currentVideo.title,
        description: currentVideo.description,
        video_url: currentVideo.videoFile.name, // Temporary name
        tests: currentVideo.tests, // Include tests from currentVideo
        words: currentVideo.words, // Include words from currentVideo
      } as CourseVideo,
    ]);

    setCurrentVideo({
      title: '',
      description: '',
      videoFile: null,
      tests: [],
      words: [],
      startSecond: '',
      endSecond: '',
    });
    setWordInput('');
    setError('');
  };

  const handleRemoveCourseVideo = (index: number) => {
    const video = courseVideos[index];

    // If this video has a URL (existing video), just remove it from the list
    // If this video is new (no full URL), also remove its file and crop data
    if (!video.video_url.startsWith('http')) {
      // This is a new video, find its index in videoFiles
      const newVideoIndex = courseVideos.slice(0, index).filter(v => !v.video_url.startsWith('http')).length;
      setVideoFiles(videoFiles.filter((_, i) => i !== newVideoIndex));
      setVideoCropData(videoCropData.filter((_, i) => i !== newVideoIndex));
    } else {
      // Remove any replacement file for this video
      const newReplacements = new Map(replacementVideoFiles);
      newReplacements.delete(video.video_url);
      setReplacementVideoFiles(newReplacements);
    }

    setCourseVideos(courseVideos.filter((_, i) => i !== index));
  };

  // Start editing an existing video
  const handleStartEditVideo = (index: number) => {
    const video = courseVideos[index];
    setEditingVideoIndex(index);
    setEditingVideoData({
      title: video.title,
      description: video.description,
      words: video.words || [],
      newVideoFile: null,
      cropStartSecond: '',
      cropEndSecond: '',
    });
  };

  // Cancel editing
  const handleCancelEditVideo = () => {
    setEditingVideoIndex(null);
    setEditingVideoData({
      title: '',
      description: '',
      words: [],
      newVideoFile: null,
      cropStartSecond: '',
      cropEndSecond: '',
    });
  };

  // Save edited video
  const handleSaveEditVideo = () => {
    if (editingVideoIndex === null) return;

    const video = courseVideos[editingVideoIndex];
    const updatedVideos = [...courseVideos];

    updatedVideos[editingVideoIndex] = {
      ...video,
      title: editingVideoData.title,
      description: editingVideoData.description,
      words: editingVideoData.words,
    };

    // If a new video file was selected, track it for replacement along with crop data
    if (editingVideoData.newVideoFile && video.video_url.startsWith('http')) {
      const newReplacements = new Map(replacementVideoFiles);
      newReplacements.set(video.video_url, editingVideoData.newVideoFile);
      setReplacementVideoFiles(newReplacements);

      // Save crop data for replacement video
      const newCropData = new Map(replacementVideoCropData);
      if (editingVideoData.cropStartSecond !== '' || editingVideoData.cropEndSecond !== '') {
        newCropData.set(video.video_url, {
          startSecond: editingVideoData.cropStartSecond,
          endSecond: editingVideoData.cropEndSecond,
        });
      } else {
        newCropData.delete(video.video_url);
      }
      setReplacementVideoCropData(newCropData);
    }

    setCourseVideos(updatedVideos);
    handleCancelEditVideo();
  };

  // Handle video file selection for editing existing video
  const handleEditVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setError('Please select a video file');
      return;
    }

    setEditingVideoData(prev => ({ ...prev, newVideoFile: file }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!id) {
      setError('Course ID is missing');
      return;
    }

    // Auto-add current video if it has title and file
    let finalCourseVideos = [...courseVideos];
    let finalVideoFiles = [...videoFiles];
    let finalVideoCropData = [...videoCropData];

    if (currentVideo.title && currentVideo.videoFile) {
      finalVideoFiles.push(currentVideo.videoFile);
      finalCourseVideos.push({
        title: currentVideo.title,
        description: currentVideo.description,
        video_url: currentVideo.videoFile.name,
        tests: currentVideo.tests,
        words: currentVideo.words,
      } as CourseVideo);
      finalVideoCropData.push({
        startSecond: currentVideo.startSecond,
        endSecond: currentVideo.endSecond,
      });
    }

    try {
      setIsSubmitting(true);

      // Create FormData
      const formDataToSend = new FormData();

      // Add basic fields
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('level', formData.level.toString());
      formDataToSend.append('difficulty', formData.difficulty);
      formDataToSend.append('order', formData.order.toString());
      formDataToSend.append('path', formData.path.toString());
      formDataToSend.append('duration', formData.duration.toString());
      formDataToSend.append('introduction_text', formData.introduction_text);
      formDataToSend.append('isActive', formData.isActive.toString());

      // Add games
      formDataToSend.append('games', JSON.stringify(selectedGameIds));

      // Add tasks (always send, even if empty, to allow removal)
      formDataToSend.append('tasks', JSON.stringify(selectedTaskIds));

      // Add files only if they were changed
      if (thumbnailFile) {
        formDataToSend.append('thumbnail', thumbnailFile);
      }
      if (titleTextImageFile) {
        formDataToSend.append('title_text_image', titleTextImageFile);
      }
      if (backgroundImageFile) {
        formDataToSend.append('background_image', backgroundImageFile);
      }
      if (introVideoFile) {
        formDataToSend.append('introduction_video', introVideoFile);
        // Add intro video crop params if set (for new upload)
        if (introVideoStartSecond !== '' && introVideoStartSecond > 0) {
          formDataToSend.append('introduction_video_start_second', introVideoStartSecond.toString());
        }
        if (introVideoEndSecond !== '' && introVideoEndSecond > 0) {
          formDataToSend.append('introduction_video_end_second', introVideoEndSecond.toString());
        }
      }

      // Build the course videos data and files list
      // We need to handle three cases:
      // 1. Existing videos without replacement - keep their video_url (no crop data)
      // 2. Existing videos with replacement - upload new file with crop data
      // 3. New videos - upload new file with crop data
      const courseVideosData: Array<Record<string, any>> = [];

      const allVideoFiles: File[] = [];

      // Track index for new videos (those without http URL)
      let newVideoIndex = 0;

      finalCourseVideos.forEach((video) => {
        const isExistingVideo = video.video_url && video.video_url.startsWith('http');
        const hasReplacement = isExistingVideo && replacementVideoFiles.has(video.video_url);

        if (isExistingVideo && !hasReplacement) {
          // Existing video without replacement - keep the URL (no crop data)
          courseVideosData.push({
            title: video.title,
            description: video.description,
            video_url: video.video_url,
            tests: video.tests || [],
            words: video.words || [],
          });
        } else if (isExistingVideo && hasReplacement) {
          // Existing video with replacement - upload new file with crop data
          const replacementFile = replacementVideoFiles.get(video.video_url)!;
          allVideoFiles.push(replacementFile);
          const videoData: Record<string, any> = {
            title: video.title,
            description: video.description,
            // video_url omitted - backend will assign from uploaded file
            tests: video.tests || [],
            words: video.words || [],
          };
          // Add crop data for replacement video if set
          const cropData = replacementVideoCropData.get(video.video_url);
          if (cropData) {
            if (cropData.startSecond !== '' && cropData.startSecond > 0) {
              videoData.start_second = cropData.startSecond;
            }
            if (cropData.endSecond !== '' && cropData.endSecond > 0) {
              videoData.end_second = cropData.endSecond;
            }
          }
          courseVideosData.push(videoData);
        } else {
          // New video - upload file with crop data
          allVideoFiles.push(finalVideoFiles[newVideoIndex]);
          const cropData = finalVideoCropData[newVideoIndex] || { startSecond: '', endSecond: '' };
          const videoData: Record<string, any> = {
            title: video.title,
            description: video.description,
            // video_url omitted - backend will assign from uploaded file
            tests: video.tests || [],
            words: video.words || [],
          };
          // Add crop values if set
          if (cropData.startSecond !== '' && cropData.startSecond > 0) {
            videoData.start_second = cropData.startSecond;
          }
          if (cropData.endSecond !== '' && cropData.endSecond > 0) {
            videoData.end_second = cropData.endSecond;
          }
          courseVideosData.push(videoData);
          newVideoIndex++;
        }
      });

      // Add all video files (replacements + new videos)
      allVideoFiles.forEach(file => {
        formDataToSend.append('course_videos', file);
      });

      // Add course videos metadata
      formDataToSend.append('course_videos_data', JSON.stringify(courseVideosData));

      await api.courses.update(id, formDataToSend);

      navigate('/courses');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to update course');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/courses')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Edit Course</h1>
          <p className="text-muted-foreground">Update course information</p>
        </div>
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Update the course details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order">Order</Label>
                <Input
                  id="order"
                  type="number"
                  min="1"
                  value={formData.order}
                  onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 1 })}
                  required
                />
                <p className="text-xs text-muted-foreground">Sequential order for course unlocking</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="path">Path</Label>
                <Input
                  id="path"
                  type="number"
                  min="1"
                  value={formData.path}
                  onChange={(e) => setFormData({ ...formData, path: parseInt(e.target.value) || 1 })}
                  required
                />
                <p className="text-xs text-muted-foreground">Path number for grouping courses</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="level">Level</Label>
                <Input
                  id="level"
                  type="number"
                  min="1"
                  max="10"
                  value={formData.level}
                  onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select
                  id="difficulty"
                  value={formData.difficulty}
                  onChange={(e) =>
                    setFormData({ ...formData, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })
                  }
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Duration (seconds)</Label>
              <Input
                id="duration"
                type="number"
                min="0"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="thumbnail">Thumbnail Image</Label>
              {thumbnailFile && thumbnailPreviewUrl ? (
                <div className="mb-2 space-y-2">
                  <p className="text-sm text-green-600">New file selected: {thumbnailFile.name}</p>
                  <img
                    src={thumbnailPreviewUrl}
                    alt="New thumbnail preview"
                    className="w-32 h-32 object-cover rounded-lg border"
                  />
                </div>
              ) : formData.thumbnail ? (
                <div className="mb-2">
                  <p className="text-sm text-muted-foreground">Current thumbnail</p>
                  <img
                    src={formData.thumbnail}
                    alt="Current thumbnail"
                    className="w-32 h-32 object-cover rounded-lg border"
                  />
                </div>
              ) : null}
              <Input
                id="thumbnail"
                type="file"
                accept="image/*"
                onChange={handleThumbnailUpload}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="title_text_image">Title Text Image</Label>
              {titleTextImageFile && titleTextImagePreviewUrl ? (
                <div className="mb-2 space-y-2">
                  <p className="text-sm text-green-600">New file selected: {titleTextImageFile.name}</p>
                  <img
                    src={titleTextImagePreviewUrl}
                    alt="New title text image preview"
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              ) : formData.title_text_image ? (
                <div className="mb-2 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Current: {formData.title_text_image.split('/').pop()}
                  </p>
                  <img
                    src={formData.title_text_image}
                    alt="Current title text image"
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              ) : null}
              <Input
                id="title_text_image"
                type="file"
                accept="image/*"
                onChange={handleTitleTextImageUpload}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="background_image">Background Image</Label>
              {backgroundImageFile && backgroundImagePreviewUrl ? (
                <div className="mb-2 space-y-2">
                  <p className="text-sm text-green-600">New file selected: {backgroundImageFile.name}</p>
                  <img
                    src={backgroundImagePreviewUrl}
                    alt="New background image preview"
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              ) : formData.background_image ? (
                <div className="mb-2 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Current: {formData.background_image.split('/').pop()}
                  </p>
                  <img
                    src={formData.background_image}
                    alt="Current background image"
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              ) : null}
              <Input
                id="background_image"
                type="file"
                accept="image/*"
                onChange={handleBackgroundImageUpload}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="isActive">Status</Label>
              <Select
                id="isActive"
                value={formData.isActive ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'active' })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Introduction</CardTitle>
            <CardDescription>Course introduction video and text</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="introduction_text">Introduction Text</Label>
              <Textarea
                id="introduction_text"
                value={formData.introduction_text}
                onChange={(e) => setFormData({ ...formData, introduction_text: e.target.value })}
                required
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="intro_video">Introduction Video</Label>
              {/* Show current video or new video preview */}
              {introVideoFile && introVideoPreviewUrl ? (
                <div className="mb-2 space-y-2">
                  <p className="text-sm text-green-600">New file selected: {introVideoFile.name}</p>
                  <video
                    src={introVideoPreviewUrl}
                    controls
                    className="w-full max-w-md rounded-lg border"
                  />
                  {/* Intro Video Crop Settings */}
                  <div className="p-3 border rounded-md bg-muted/30 space-y-3 max-w-md">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Scissors className="h-4 w-4" />
                      Video Trim Settings
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label htmlFor="intro-video-start" className="text-xs">
                          Trim from start (seconds)
                        </Label>
                        <Input
                          id="intro-video-start"
                          type="number"
                          min="0"
                          step="0.1"
                          placeholder="0"
                          value={introVideoStartSecond}
                          onChange={(e) => setIntroVideoStartSecond(e.target.value ? parseFloat(e.target.value) : '')}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="intro-video-end" className="text-xs">
                          Trim from end (seconds)
                        </Label>
                        <Input
                          id="intro-video-end"
                          type="number"
                          min="0"
                          step="0.1"
                          placeholder="0"
                          value={introVideoEndSecond}
                          onChange={(e) => setIntroVideoEndSecond(e.target.value ? parseFloat(e.target.value) : '')}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Specify seconds to trim from the beginning and end of the video
                    </p>
                  </div>
                </div>
              ) : formData.introduction_video ? (
                <div className="mb-2 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Current: {formData.introduction_video.split('/').pop()}
                  </p>
                  <video
                    src={formData.introduction_video}
                    controls
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              ) : null}
              <Input
                id="intro_video"
                type="file"
                accept="video/*"
                onChange={handleIntroVideoUpload}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Course Videos</CardTitle>
            <CardDescription>Update lesson videos</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4 p-4 border rounded-lg">
              <div className="space-y-2">
                <Label htmlFor="video_title">Video Title</Label>
                <Input
                  id="video_title"
                  value={videoTitleInput}
                  onChange={(e) => handleVideoTitleChange(e.target.value)}
                  placeholder="e.g., Lesson 1: Introduction"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="video_description">Video Description</Label>
                <Textarea
                  id="video_description"
                  value={videoDescInput}
                  onChange={(e) => handleVideoDescChange(e.target.value)}
                  placeholder="Describe what this video covers"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="video_file">Video File</Label>
                <Input
                  id="video_file"
                  type="file"
                  accept="video/*"
                  onChange={handleCourseVideoUpload}
                />
                {currentVideo.videoFile && currentVideoPreviewUrl && (
                  <div className="mt-2 space-y-2">
                    <p className="text-sm text-muted-foreground">Selected: {currentVideo.videoFile.name}</p>
                    <video
                      src={currentVideoPreviewUrl}
                      controls
                      className="w-full max-w-md rounded-lg border"
                    />
                    {/* Course Video Crop Settings */}
                    <div className="p-3 border rounded-md bg-muted/30 space-y-3 max-w-md">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Scissors className="h-4 w-4" />
                        Video Trim Settings
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <Label htmlFor="course-video-start" className="text-xs">
                            Trim from start (seconds)
                          </Label>
                          <Input
                            id="course-video-start"
                            type="number"
                            min="0"
                            step="0.1"
                            placeholder="0"
                            value={currentVideo.startSecond}
                            onChange={(e) => setCurrentVideo(prev => ({
                              ...prev,
                              startSecond: e.target.value ? parseFloat(e.target.value) : ''
                            }))}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="course-video-end" className="text-xs">
                            Trim from end (seconds)
                          </Label>
                          <Input
                            id="course-video-end"
                            type="number"
                            min="0"
                            step="0.1"
                            placeholder="0"
                            value={currentVideo.endSecond}
                            onChange={(e) => setCurrentVideo(prev => ({
                              ...prev,
                              endSecond: e.target.value ? parseFloat(e.target.value) : ''
                            }))}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Specify seconds to trim from the beginning and end of the video
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Quizzes</Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingTestsForVideo('current')}
                    className="flex-1"
                  >
                    <ClipboardList className="mr-2 h-4 w-4" />
                    Manage Quizzes ({currentVideo.tests.length})
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Pronunciation Practice Words</Label>
                <p className="text-xs text-muted-foreground">
                  Add words for pronunciation exercises and vocabulary building
                </p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter a word (e.g., apple)"
                    value={wordInput}
                    onChange={(e) => setWordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const word = wordInput.trim();
                        if (word && !currentVideo.words.includes(word)) {
                          setCurrentVideo(prev => ({ ...prev, words: [...prev.words, word] }));
                          setWordInput('');
                        }
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const word = wordInput.trim();
                      if (word && !currentVideo.words.includes(word)) {
                        setCurrentVideo(prev => ({ ...prev, words: [...prev.words, word] }));
                        setWordInput('');
                      }
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {currentVideo.words.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {currentVideo.words.map((word, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-sm"
                      >
                        <span>{word}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentVideo(prev => ({
                              ...prev,
                              words: prev.words.filter((_, i) => i !== index)
                            }));
                          }}
                          className="hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Button type="button" onClick={handleAddCourseVideo} className="w-full">
                <Plus className="mr-2 h-4 w-4" />
                Add Video to Course
              </Button>
            </div>

            {courseVideos.length > 0 && (
              <div className="space-y-2">
                <Label>Course Videos ({courseVideos.length})</Label>
                <div className="space-y-3">
                  {courseVideos.map((video, index) => (
                    <div
                      key={index}
                      className="p-4 border rounded-lg"
                    >
                      {editingVideoIndex === index ? (
                        // Edit mode
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm text-muted-foreground">Editing Video #{index + 1}</span>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleCancelEditVideo}
                              >
                                <X className="mr-1 h-4 w-4" />
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                variant="default"
                                size="sm"
                                onClick={handleSaveEditVideo}
                              >
                                <Check className="mr-1 h-4 w-4" />
                                Save
                              </Button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label>Title</Label>
                            <Input
                              value={editingVideoData.title}
                              onChange={(e) => setEditingVideoData(prev => ({ ...prev, title: e.target.value }))}
                              placeholder="Video title"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea
                              value={editingVideoData.description}
                              onChange={(e) => setEditingVideoData(prev => ({ ...prev, description: e.target.value }))}
                              placeholder="Video description"
                              rows={2}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Words</Label>
                            {editingVideoData.words.length > 0 ? (
                              <div className="space-y-2">
                                {editingVideoData.words.map((word, wordIndex) => (
                                  <Input
                                    key={wordIndex}
                                    value={typeof word === 'string' ? word : word.text}
                                    onChange={(e) => {
                                      const words = [...editingVideoData.words];
                                      words[wordIndex] =
                                        typeof word === 'string'
                                          ? e.target.value
                                          : { ...word, text: e.target.value };
                                      setEditingVideoData(prev => ({ ...prev, words }));
                                    }}
                                    placeholder="Word or phrase"
                                  />
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground">No words added</p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label>Replace Video File (Optional)</Label>
                            <Input
                              type="file"
                              accept="video/*"
                              onChange={handleEditVideoFileChange}
                            />
                            {editingVideoData.newVideoFile && editingVideoPreviewUrl ? (
                              <div className="mt-2 space-y-2">
                                <p className="text-sm text-green-600">
                                  New file selected: {editingVideoData.newVideoFile.name}
                                </p>
                                <video
                                  src={editingVideoPreviewUrl}
                                  controls
                                  className="w-full max-w-sm rounded-lg border"
                                />
                              </div>
                            ) : video.video_url && video.video_url.startsWith('http') ? (
                              <div className="mt-2 space-y-2">
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Video className="h-3 w-3" />
                                  Current: {video.video_url.split('/').pop()}
                                </p>
                                <video
                                  src={video.video_url}
                                  controls
                                  className="w-full max-w-sm rounded-lg border"
                                />
                              </div>
                            ) : null}
                          </div>

                          {/* Video Trim Settings - Only for replacement videos */}
                          {editingVideoData.newVideoFile && (
                            <div className="p-3 border rounded-md bg-muted/30 space-y-3">
                              <div className="flex items-center gap-2 text-sm font-medium">
                                <Scissors className="h-4 w-4" />
                                Video Trim Settings
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <Label htmlFor={`edit-video-start-${index}`} className="text-xs">
                                    Trim from start (seconds)
                                  </Label>
                                  <Input
                                    id={`edit-video-start-${index}`}
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    placeholder="0"
                                    value={editingVideoData.cropStartSecond}
                                    onChange={(e) => setEditingVideoData(prev => ({
                                      ...prev,
                                      cropStartSecond: e.target.value ? parseFloat(e.target.value) : ''
                                    }))}
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label htmlFor={`edit-video-end-${index}`} className="text-xs">
                                    Trim from end (seconds)
                                  </Label>
                                  <Input
                                    id={`edit-video-end-${index}`}
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    placeholder="0"
                                    value={editingVideoData.cropEndSecond}
                                    onChange={(e) => setEditingVideoData(prev => ({
                                      ...prev,
                                      cropEndSecond: e.target.value ? parseFloat(e.target.value) : ''
                                    }))}
                                  />
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Specify seconds to trim from the beginning and end of the video
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        // View mode
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="font-medium">{video.title || 'Untitled Video'}</p>
                            {video.description && (
                              <p className="text-sm text-muted-foreground">{video.description}</p>
                            )}
                            <div className="flex items-center gap-3 mt-1 flex-wrap">
                              <p className="text-xs text-muted-foreground">
                                {(video.tests || []).length} test{(video.tests || []).length !== 1 ? 's' : ''}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {(video.words || []).length} word{(video.words || []).length !== 1 ? 's' : ''}
                              </p>
                              {video.video_url && video.video_url.startsWith('http') && (
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Video className="h-3 w-3" />
                                  {replacementVideoFiles.has(video.video_url) ? (
                                    <span className="text-green-600">
                                      Will replace: {replacementVideoFiles.get(video.video_url)?.name}
                                    </span>
                                  ) : (
                                    video.video_url.split('/').pop()
                                  )}
                                </p>
                              )}
                              {/* Show trim indicator for replacement videos */}
                              {video.video_url && replacementVideoCropData.has(video.video_url) && (() => {
                                const cropData = replacementVideoCropData.get(video.video_url)!;
                                const startSec = cropData.startSecond || 0;
                                const endSec = cropData.endSecond || 0;
                                if (startSec > 0 || endSec > 0) {
                                  return (
                                    <p className="text-xs text-blue-600 flex items-center gap-1">
                                      <Scissors className="h-3 w-3" />
                                      Trim: {startSec}s - {endSec}s
                                    </p>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setPreviewVideoIndex(index)}
                              title="Preview video"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleStartEditVideo(index)}
                            >
                              <Pencil className="mr-1 h-4 w-4" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingTestsForVideo(index)}
                            >
                              <ClipboardList className="mr-1 h-4 w-4" />
                              Quizzes
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveCourseVideo(index)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <GameSelector
          selectedGameIds={selectedGameIds}
          onChange={setSelectedGameIds}
        />

        <TaskSelector
          selectedTaskIds={selectedTaskIds}
          onChange={setSelectedTaskIds}
        />

        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate('/courses')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              'Update Course'
            )}
          </Button>
        </div>
      </form>

      {editingTestsForVideo !== null && (
        <VideoTestManager
          videoTitle={
            editingTestsForVideo === 'current'
              ? currentVideo.title || 'New Video'
              : courseVideos[editingTestsForVideo]?.title || 'Untitled Video'
          }
          tests={
            editingTestsForVideo === 'current'
              ? currentVideo.tests || []
              : courseVideos[editingTestsForVideo]?.tests || []
          }
          onTestsChange={(tests) => {
            if (editingTestsForVideo === 'current') {
              setCurrentVideo(prev => ({ ...prev, tests }));
            } else {
              setCourseVideos(prev => {
                const updated = [...prev];
                if (updated[editingTestsForVideo]) {
                  updated[editingTestsForVideo] = {
                    ...updated[editingTestsForVideo],
                    tests,
                  };
                }
                return updated;
              });
            }
          }}
          onClose={() => setEditingTestsForVideo(null)}
        />
      )}

      {previewVideoIndex !== null && courseVideos[previewVideoIndex] && (
        <Dialog open={true} onOpenChange={() => setPreviewVideoIndex(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                Preview: {courseVideos[previewVideoIndex].title || 'Untitled Video'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {courseVideos[previewVideoIndex].description && (
                <p className="text-sm text-muted-foreground">
                  {courseVideos[previewVideoIndex].description}
                </p>
              )}
              {(() => {
                const video = courseVideos[previewVideoIndex];
                const isExistingVideo = video.video_url && video.video_url.startsWith('http');

                if (previewDialogVideoUrl) {
                  // Show preview from memoized object URL (replacement or new video)
                  return (
                    <video
                      src={previewDialogVideoUrl}
                      controls
                      className="w-full rounded-lg border"
                    />
                  );
                } else if (isExistingVideo) {
                  // Show existing video from server
                  return (
                    <video
                      src={video.video_url}
                      controls
                      className="w-full rounded-lg border"
                    />
                  );
                }
                return null;
              })()}
              {courseVideos[previewVideoIndex].tests &&
                courseVideos[previewVideoIndex].tests.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {courseVideos[previewVideoIndex].tests.length} quiz
                    {courseVideos[previewVideoIndex].tests.length !== 1 ? 'zes' : ''} attached
                  </p>
                )}
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={() => setPreviewVideoIndex(null)}>Close</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
