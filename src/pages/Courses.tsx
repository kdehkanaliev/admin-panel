import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, type Course } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Play, Clock, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export const Courses: React.FC = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [courseToPreview, setCourseToPreview] = useState<Course | null>(null);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await api.courses.getAll();
      setCourses(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load courses');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteClick = (course: Course) => {
    setCourseToDelete(course);
    setDeleteDialogOpen(true);
  };

  const handlePreviewClick = (course: Course) => {
    setCourseToPreview(course);
    setPreviewDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!courseToDelete) return;

    try {
      setIsDeleting(true);
      await api.courses.delete(courseToDelete._id);
      setDeleteDialogOpen(false);
      setCourseToDelete(null);
      loadCourses();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to delete course');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Loading courses...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Courses</h1>
          <p className="text-muted-foreground">Manage educational courses and lessons</p>
        </div>
        <Button onClick={() => navigate('/courses/create')}>
          <Plus className="mr-2 h-4 w-4" />
          Create Course
        </Button>
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Courses</CardTitle>
          <CardDescription>A list of all available courses</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Path</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Videos</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">
                    No courses found. Create your first course to get started.
                  </TableCell>
                </TableRow>
              ) : (
                courses.map((course) => (
                  <TableRow key={course._id}>
                    <TableCell>{course.order}</TableCell>
                    <TableCell>{course.path}</TableCell>
                    <TableCell className="font-medium">{course.title}</TableCell>
                    <TableCell>{course.level}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          course.difficulty === 'easy'
                            ? 'bg-green-100 text-green-700'
                            : course.difficulty === 'medium'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {course.difficulty}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Play className="h-3 w-3" />
                        {(course.course_videos || []).length}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(course.duration)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          course.isActive
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {course.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handlePreviewClick(course)}
                          title="Preview"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => navigate(`/courses/edit/${course._id}`)}
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteClick(course)}
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Course</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{courseToDelete?.title}"? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Course Preview: {courseToPreview?.title}</DialogTitle>
            <DialogDescription>
              Preview course content including title image and videos
            </DialogDescription>
          </DialogHeader>
          {courseToPreview && (
            <div className="space-y-6">
              {/* Title Text Image Section */}
              {courseToPreview.title_text_image && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-lg">Title Text Image</h3>
                  <img
                    src={courseToPreview.title_text_image}
                    alt={`${courseToPreview.title} - Title Image`}
                    className="w-full rounded-lg border"
                  />
                </div>
              )}

              {/* Course Videos Section */}
              {courseToPreview.course_videos && courseToPreview.course_videos.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">
                    Course Videos ({courseToPreview.course_videos.length})
                  </h3>
                  <div className="space-y-4">
                    {courseToPreview.course_videos.map((video, index) => (
                      <div key={index} className="border rounded-lg p-4 space-y-3">
                        <div>
                          <h4 className="font-medium">
                            {index + 1}. {video.title}
                          </h4>
                          {video.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {video.description}
                            </p>
                          )}
                        </div>
                        {video.video_url && (
                          <video
                            src={video.video_url}
                            controls
                            className="w-full rounded-lg border"
                          />
                        )}
                        {video.tests && video.tests.length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {video.tests.length} quiz{video.tests.length !== 1 ? 'zes' : ''} attached
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!courseToPreview.title_text_image &&
               (!courseToPreview.course_videos || courseToPreview.course_videos.length === 0) && (
                <p className="text-center text-muted-foreground py-8">
                  No preview content available for this course
                </p>
              )}
            </div>
          )}
          <div className="flex justify-end mt-4">
            <Button onClick={() => setPreviewDialogOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
