import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type Course, type CourseVideo } from '@/lib/api';
import { uploadVideoToS3, uploadImageToS3 } from '@/utils/s3Upload';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Plus, Trash2, Loader2 } from 'lucide-react';

export const EditCourse: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    level: 1,
    difficulty: 'easy' as 'easy' | 'medium' | 'hard',
    thumbnail: '',
    duration: 0,
    introduction_video: '',
    introduction_text: '',
    isActive: true,
  });

  const [courseVideos, setCourseVideos] = useState<CourseVideo[]>([]);
  const [currentVideo, setCurrentVideo] = useState({
    title: '',
    description: '',
    video_url: '',
  });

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
      setFormData({
        title: course.title,
        description: course.description,
        level: course.level,
        difficulty: course.difficulty,
        thumbnail: course.thumbnail,
        duration: course.duration,
        introduction_video: course.introduction_video,
        introduction_text: course.introduction_text,
        isActive: course.isActive,
      });
      setCourseVideos(course.course_videos);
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

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadProgress({ ...uploadProgress, thumbnail: 0 });
      const result = await uploadImageToS3(file, (progress) => {
        setUploadProgress({ ...uploadProgress, thumbnail: progress.percentage });
      });

      if (result.success && result.url) {
        setFormData({ ...formData, thumbnail: result.url });
        setError('');
      } else {
        setError(result.error || 'Failed to upload thumbnail');
      }
    } catch (err) {
      setError('Failed to upload thumbnail');
    } finally {
      setUploadProgress({ ...uploadProgress, thumbnail: 100 });
    }
  };

  const handleIntroVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadProgress({ ...uploadProgress, intro_video: 0 });
      const result = await uploadVideoToS3(file, (progress) => {
        setUploadProgress({ ...uploadProgress, intro_video: progress.percentage });
      });

      if (result.success && result.url) {
        setFormData({ ...formData, introduction_video: result.url });
        setError('');
      } else {
        setError(result.error || 'Failed to upload introduction video');
      }
    } catch (err) {
      setError('Failed to upload introduction video');
    } finally {
      setUploadProgress({ ...uploadProgress, intro_video: 100 });
    }
  };

  const handleCourseVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadProgress({ ...uploadProgress, course_video: 0 });
      const result = await uploadVideoToS3(file, (progress) => {
        setUploadProgress({ ...uploadProgress, course_video: progress.percentage });
      });

      if (result.success && result.url) {
        setCurrentVideo({ ...currentVideo, video_url: result.url });
        setError('');
      } else {
        setError(result.error || 'Failed to upload course video');
      }
    } catch (err) {
      setError('Failed to upload course video');
    } finally {
      setUploadProgress({ ...uploadProgress, course_video: 100 });
    }
  };

  const handleAddCourseVideo = () => {
    if (!currentVideo.title || !currentVideo.video_url) {
      setError('Please provide video title and upload the video');
      return;
    }

    setCourseVideos([
      ...courseVideos,
      {
        ...currentVideo,
        tests: [],
      },
    ]);

    setCurrentVideo({
      title: '',
      description: '',
      video_url: '',
    });
    setError('');
  };

  const handleRemoveCourseVideo = (index: number) => {
    setCourseVideos(courseVideos.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!id) {
      setError('Course ID is missing');
      return;
    }

    if (!formData.thumbnail) {
      setError('Please upload a thumbnail image');
      return;
    }

    if (!formData.introduction_video) {
      setError('Please upload an introduction video');
      return;
    }

    if (courseVideos.length === 0) {
      setError('Please add at least one course video');
      return;
    }

    try {
      setIsSubmitting(true);

      await api.courses.update(id, {
        ...formData,
        course_videos: courseVideos,
      });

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
        <p className="text-muted-foreground">Loading course...</p>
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select
                  value={formData.difficulty}
                  onValueChange={(value: 'easy' | 'medium' | 'hard') =>
                    setFormData({ ...formData, difficulty: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="thumbnail">Thumbnail Image</Label>
              {formData.thumbnail && (
                <div className="mb-2">
                  <img
                    src={formData.thumbnail}
                    alt="Current thumbnail"
                    className="w-32 h-32 object-cover rounded-lg"
                  />
                </div>
              )}
              <div className="flex items-center gap-4">
                <Input
                  id="thumbnail"
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailUpload}
                  className="flex-1"
                />
                {uploadProgress.thumbnail !== undefined && uploadProgress.thumbnail < 100 && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="isActive">Status</Label>
              <Select
                value={formData.isActive ? 'active' : 'inactive'}
                onValueChange={(value) => setFormData({ ...formData, isActive: value === 'active' })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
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
              {formData.introduction_video && (
                <p className="text-sm text-muted-foreground mb-2">Current: {formData.introduction_video.split('/').pop()}</p>
              )}
              <div className="flex items-center gap-4">
                <Input
                  id="intro_video"
                  type="file"
                  accept="video/*"
                  onChange={handleIntroVideoUpload}
                  className="flex-1"
                />
                {uploadProgress.intro_video !== undefined && uploadProgress.intro_video < 100 && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
              </div>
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
                  value={currentVideo.title}
                  onChange={(e) => setCurrentVideo({ ...currentVideo, title: e.target.value })}
                  placeholder="e.g., Lesson 1: Introduction"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="video_description">Video Description</Label>
                <Textarea
                  id="video_description"
                  value={currentVideo.description}
                  onChange={(e) =>
                    setCurrentVideo({ ...currentVideo, description: e.target.value })
                  }
                  placeholder="Describe what this video covers"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="video_file">Video File</Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="video_file"
                    type="file"
                    accept="video/*"
                    onChange={handleCourseVideoUpload}
                    className="flex-1"
                  />
                  {uploadProgress.course_video !== undefined &&
                    uploadProgress.course_video < 100 && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                </div>
                {currentVideo.video_url && (
                  <p className="text-sm text-muted-foreground">Uploaded successfully</p>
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
                <div className="space-y-2">
                  {courseVideos.map((video, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{video.title}</p>
                        {video.description && (
                          <p className="text-sm text-muted-foreground">{video.description}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveCourseVideo(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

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
    </div>
  );
};
