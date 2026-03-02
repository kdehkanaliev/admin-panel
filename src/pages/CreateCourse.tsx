import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, type CourseVideo, type CourseTest } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { ArrowLeft, Plus, Trash2, Loader2, ClipboardList, Eye, Scissors, X } from 'lucide-react';
import { VideoTestManager } from '@/components/VideoTestManager';
import { GameSelector } from '@/components/GameSelector';
import { TaskSelector } from '@/components/TaskSelector';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export const CreateCourse: React.FC = () => {
  const navigate = useNavigate();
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
  });

  // File states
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

  // Store video files separately to send with form
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  // Store crop values for each video
  const [videoCropData, setVideoCropData] = useState<Array<{ startSecond: number | ''; endSecond: number | '' }>>([]);
  // 'current' means editing tests for currentVideo, number means editing for courseVideos[index]
  const [editingTestsForVideo, setEditingTestsForVideo] = useState<number | 'current' | null>(null);
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [previewVideoIndex, setPreviewVideoIndex] = useState<number | null>(null);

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
  }, [currentVideo.title, currentVideo.description]);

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

  // Memoize preview video URL based on the video being previewed
  const previewDialogVideoUrl = useMemo(() => {
    if (previewVideoIndex === null || !videoFiles[previewVideoIndex]) return null;
    return URL.createObjectURL(videoFiles[previewVideoIndex]);
  }, [previewVideoIndex, videoFiles]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
      if (titleTextImagePreviewUrl) URL.revokeObjectURL(titleTextImagePreviewUrl);
      if (backgroundImagePreviewUrl) URL.revokeObjectURL(backgroundImagePreviewUrl);
      if (introVideoPreviewUrl) URL.revokeObjectURL(introVideoPreviewUrl);
      if (currentVideoPreviewUrl) URL.revokeObjectURL(currentVideoPreviewUrl);
      if (previewDialogVideoUrl) URL.revokeObjectURL(previewDialogVideoUrl);
    };
  }, [thumbnailPreviewUrl, titleTextImagePreviewUrl, backgroundImagePreviewUrl, introVideoPreviewUrl, currentVideoPreviewUrl, previewDialogVideoUrl]);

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

    // Store crop data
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
    setCourseVideos(courseVideos.filter((_, i) => i !== index));
    setVideoFiles(videoFiles.filter((_, i) => i !== index));
    setVideoCropData(videoCropData.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!thumbnailFile) {
      setError('Please upload a thumbnail image');
      return;
    }

    if (!introVideoFile) {
      setError('Please upload an introduction video');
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

    if (finalCourseVideos.length === 0) {
      setError('Please add at least one course video');
      return;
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

      // Add games if any selected
      if (selectedGameIds.length > 0) {
        formDataToSend.append('games', JSON.stringify(selectedGameIds));
      }

      // Add tasks if any selected
      if (selectedTaskIds.length > 0) {
        formDataToSend.append('tasks', JSON.stringify(selectedTaskIds));
      }

      // Add files
      formDataToSend.append('thumbnail', thumbnailFile);
      if (titleTextImageFile) {
        formDataToSend.append('title_text_image', titleTextImageFile);
      }
      if (backgroundImageFile) {
        formDataToSend.append('background_image', backgroundImageFile);
      }
      formDataToSend.append('introduction_video', introVideoFile);

      // Add intro video crop params if set
      if (introVideoStartSecond !== '' && introVideoStartSecond > 0) {
        formDataToSend.append('introduction_video_start_second', introVideoStartSecond.toString());
      }
      if (introVideoEndSecond !== '' && introVideoEndSecond > 0) {
        formDataToSend.append('introduction_video_end_second', introVideoEndSecond.toString());
      }

      // Add course video files
      finalVideoFiles.forEach(file => {
        formDataToSend.append('course_videos', file);
      });

      // Add course videos metadata with crop values
      const courseVideosData = finalCourseVideos.map((video, index) => {
        const cropData = finalVideoCropData[index] || { startSecond: '', endSecond: '' };
        const data: Record<string, any> = {
          title: video.title,
          description: video.description,
          tests: video.tests || [],
          words: video.words || [],
        };
        if (cropData.startSecond !== '' && cropData.startSecond > 0) {
          data.start_second = cropData.startSecond;
        }
        if (cropData.endSecond !== '' && cropData.endSecond > 0) {
          data.end_second = cropData.endSecond;
        }
        return data;
      });
      formDataToSend.append('course_videos_data', JSON.stringify(courseVideosData));

      await api.courses.create(formDataToSend);

      navigate('/courses');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to create course');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/courses')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create Course</h1>
          <p className="text-muted-foreground">Add a new educational course</p>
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
            <CardDescription>Enter the course details</CardDescription>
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
              <Input
                id="thumbnail"
                type="file"
                accept="image/*"
                onChange={handleThumbnailUpload}
              />
              {thumbnailFile && thumbnailPreviewUrl && (
                <div className="mt-2 space-y-2">
                  <p className="text-sm text-muted-foreground">Selected: {thumbnailFile.name}</p>
                  <img
                    src={thumbnailPreviewUrl}
                    alt="Thumbnail preview"
                    className="w-32 h-32 object-cover rounded-lg border"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="title_text_image">Title Text Image</Label>
              <Input
                id="title_text_image"
                type="file"
                accept="image/*"
                onChange={handleTitleTextImageUpload}
              />
              {titleTextImageFile && titleTextImagePreviewUrl && (
                <div className="mt-2 space-y-2">
                  <p className="text-sm text-muted-foreground">Selected: {titleTextImageFile.name}</p>
                  <img
                    src={titleTextImagePreviewUrl}
                    alt="Title text image preview"
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="background_image">Background Image</Label>
              <Input
                id="background_image"
                type="file"
                accept="image/*"
                onChange={handleBackgroundImageUpload}
              />
              {backgroundImageFile && backgroundImagePreviewUrl && (
                <div className="mt-2 space-y-2">
                  <p className="text-sm text-muted-foreground">Selected: {backgroundImageFile.name}</p>
                  <img
                    src={backgroundImagePreviewUrl}
                    alt="Background image preview"
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              )}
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
              <Input
                id="intro_video"
                type="file"
                accept="video/*"
                onChange={handleIntroVideoUpload}
              />
              {introVideoFile && introVideoPreviewUrl && (
                <div className="mt-2 space-y-2">
                  <p className="text-sm text-muted-foreground">Selected: {introVideoFile.name}</p>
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
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Course Videos</CardTitle>
            <CardDescription>Add lesson videos to your course</CardDescription>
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
                <Label>Added Videos ({courseVideos.length})</Label>
                <div className="space-y-2">
                  {courseVideos.map((video, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{video.title || 'Untitled Video'}</p>
                        {video.description && (
                          <p className="text-sm text-muted-foreground">{video.description}</p>
                        )}
                        <div className="flex gap-3 mt-1">
                          <p className="text-xs text-muted-foreground">
                            {(video.tests || []).length} test{(video.tests || []).length !== 1 ? 's' : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {(video.words || []).length} word{(video.words || []).length !== 1 ? 's' : ''}
                          </p>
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
                          onClick={() => setEditingTestsForVideo(index)}
                        >
                          <ClipboardList className="mr-2 h-4 w-4" />
                          Manage Quizzes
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
                Creating...
              </>
            ) : (
              'Create Course'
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

      {previewVideoIndex !== null && (
        <Dialog open={true} onOpenChange={() => setPreviewVideoIndex(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                Preview: {courseVideos[previewVideoIndex]?.title || 'Untitled Video'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {courseVideos[previewVideoIndex]?.description && (
                <p className="text-sm text-muted-foreground">
                  {courseVideos[previewVideoIndex].description}
                </p>
              )}
              {previewDialogVideoUrl && (
                <video
                  src={previewDialogVideoUrl}
                  controls
                  className="w-full rounded-lg border"
                />
              )}
              {courseVideos[previewVideoIndex]?.tests &&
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
