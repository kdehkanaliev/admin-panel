import { useEffect, useState } from 'react';
import { api, type Course, type CourseVideo } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Image, Upload, Volume2 } from 'lucide-react';

type AudioChoiceWord = {
  text: string;
  image?: string;
  audio?: string;
};

type AudioChoiceWordAsset = AudioChoiceWord & {
  key: string;
  videoId?: string;
  videoIndex: number;
  lessonTitle: string;
};

const getCourseVideoId = (video: CourseVideo) => video._id || video.id || '';

const normalizeAudioChoiceWord = (
  word: string | { text: string; image?: string; audio?: string },
): AudioChoiceWord => {
  if (typeof word === 'string') {
    return { text: word, image: '', audio: '' };
  }

  return {
    text: word.text,
    image: word.image || '',
    audio: word.audio || '',
  };
};

const getWordCount = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const getPlayableVideoWords = (video?: CourseVideo): AudioChoiceWord[] => {
  if (!video) return [];

  const words = (video.words || [])
    .map(normalizeAudioChoiceWord)
    .filter((word) => word.text && getWordCount(word.text) < 2);

  if (words.length > 0) {
    return words;
  }

  const title = video.title?.trim();

  return title && getWordCount(title) < 2
    ? [{ text: title, image: '', audio: '' }]
    : [];
};

const getCourseWords = (course: Course): AudioChoiceWordAsset[] =>
  (course.course_videos || []).flatMap((video, videoIndex) => {
    const videoId = getCourseVideoId(video);

    return getPlayableVideoWords(video).map((word) => ({
      ...word,
      key: `${videoId || videoIndex}:${word.text}`,
      videoId: videoId || undefined,
      videoIndex,
      lessonTitle: video.title,
    }));
  });

export const AudioChoiceRocketAssets = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [wordImageFiles, setWordImageFiles] = useState<Record<string, File | null>>({});
  const [wordAudioFiles, setWordAudioFiles] = useState<Record<string, File | null>>({});
  const [assetStatus, setAssetStatus] = useState<Record<string, string>>({});
  const [isAssetUploading, setIsAssetUploading] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await api.courses.getAll();
      setCourses(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedCourse = courses.find((course) => course._id === selectedCourseId);
  const selectedWords = selectedCourse ? getCourseWords(selectedCourse) : [];

  const setWordAssetStatus = (key: string, value: string) => {
    setAssetStatus((current) => ({ ...current, [key]: value }));
  };

  const setWordAssetUploading = (key: string, value: boolean) => {
    setIsAssetUploading((current) => ({ ...current, [key]: value }));
  };

  const refreshSelectedCourse = async () => {
    if (!selectedCourseId) return;

    const updatedCourse = await api.courses.getById(selectedCourseId);
    setCourses((current) =>
      current.map((course) =>
        course._id === selectedCourseId ? updatedCourse : course,
      ),
    );
  };

  const uploadWordAsset = async (
    word: AudioChoiceWordAsset,
    assetType: 'image' | 'audio',
  ) => {
    if (!selectedCourse) return;

    const key = `${assetType}:${word.key}`;
    const file =
      assetType === 'image'
        ? wordImageFiles[word.key]
        : wordAudioFiles[word.key];

    if (!file) {
      setWordAssetStatus(key, 'Choose a file first');
      return;
    }

    try {
      setWordAssetUploading(key, true);
      setWordAssetStatus(key, 'Uploading...');

      const payload = {
        courseId: selectedCourse._id,
        videoId: word.videoId,
        videoIndex: word.videoId ? undefined : word.videoIndex,
        word: word.text,
      };

      if (assetType === 'image') {
        await api.gameTypes.uploadAudioChoiceWordImage({
          ...payload,
          image: file,
        });
        setWordImageFiles((current) => ({ ...current, [word.key]: null }));
      } else {
        await api.gameTypes.uploadAudioChoiceWordAudio({
          ...payload,
          audio: file,
        });
        setWordAudioFiles((current) => ({ ...current, [word.key]: null }));
      }

      await refreshSelectedCourse();
      setWordAssetStatus(key, 'Uploaded');
    } catch (err: any) {
      setWordAssetStatus(key, err.message || 'Upload failed');
    } finally {
      setWordAssetUploading(key, false);
    }
  };

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading courses...</p>;
  }

  return (
    <Card className="border-0 shadow-none">
      <CardHeader className="px-0">
        <CardTitle>Audio Choice Rocket Configuration</CardTitle>
        <CardDescription>
          Choose a course, then upload image and audio assets for valid single-word rocket options.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 px-0">
        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {!selectedCourse && courses.length === 0 && (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            No courses found.
          </div>
        )}

        {!selectedCourse && courses.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {courses.map((course) => {
              const wordCount = getCourseWords(course).length;

              return (
                <button
                  key={course._id}
                  type="button"
                  onClick={() => {
                    setSelectedCourseId(course._id);
                    setAssetStatus({});
                  }}
                  className="rounded-lg border bg-background p-4 text-left transition hover:border-primary hover:shadow-sm"
                >
                  <div className="space-y-1">
                    <p className="text-base font-semibold">{course.title}</p>
                    {course.description && (
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {course.description}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {wordCount} valid word{wordCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {selectedCourse && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Selected course</p>
                <h3 className="text-xl font-semibold">{selectedCourse.title}</h3>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSelectedCourseId('');
                  setAssetStatus({});
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Courses
              </Button>
            </div>

            {selectedWords.length === 0 && (
              <div className="rounded-md border border-dashed p-6 text-sm text-muted-foreground">
                This course does not have valid single-word lesson titles or words metadata for the rocket game.
              </div>
            )}

            {selectedWords.map((word, index) => {
              const imageKey = `image:${word.key}`;
              const audioKey = `audio:${word.key}`;

              return (
                <Card key={word.key} className="border-2">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                      <CardTitle className="text-lg">Word #{index + 1}</CardTitle>
                      <div className="rounded-md bg-muted px-3 py-1 text-sm font-semibold">
                        {word.text}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Word</Label>
                        <Input value={word.text} disabled />
                        <p className="text-xs text-muted-foreground">
                          Lesson: {word.lessonTitle}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label>Current Assets</Label>
                        <div className="flex min-h-10 items-center gap-3 rounded-md border bg-muted/30 px-3 py-2">
                          {word.image ? (
                            <img
                              src={word.image}
                              alt={word.text}
                              className="h-10 w-10 rounded border bg-background object-contain"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded border bg-background">
                              <Image className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          {word.audio ? (
                            <audio controls src={word.audio} className="h-8 flex-1" />
                          ) : (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Volume2 className="h-4 w-4" />
                              No audio
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`rocket-word-image-${word.key}`} className="flex items-center gap-2">
                          <Image className="h-4 w-4" />
                          Word Image *
                        </Label>
                        <Input
                          id={`rocket-word-image-${word.key}`}
                          type="file"
                          accept="image/*"
                          onChange={(event) =>
                            setWordImageFiles((current) => ({
                              ...current,
                              [word.key]: event.target.files?.[0] || null,
                            }))
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full"
                          disabled={Boolean(isAssetUploading[imageKey])}
                          onClick={() => uploadWordAsset(word, 'image')}
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          {isAssetUploading[imageKey] ? 'Uploading...' : 'Upload Image'}
                        </Button>
                        {assetStatus[imageKey] && (
                          <p className="text-xs text-muted-foreground">
                            {assetStatus[imageKey]}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`rocket-word-audio-${word.key}`} className="flex items-center gap-2">
                          <Volume2 className="h-4 w-4" />
                          Word Audio (optional)
                        </Label>
                        <Input
                          id={`rocket-word-audio-${word.key}`}
                          type="file"
                          accept="audio/*"
                          onChange={(event) =>
                            setWordAudioFiles((current) => ({
                              ...current,
                              [word.key]: event.target.files?.[0] || null,
                            }))
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full"
                          disabled={Boolean(isAssetUploading[audioKey])}
                          onClick={() => uploadWordAsset(word, 'audio')}
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          {isAssetUploading[audioKey] ? 'Uploading...' : 'Upload Audio'}
                        </Button>
                        {assetStatus[audioKey] && (
                          <p className="text-xs text-muted-foreground">
                            {assetStatus[audioKey]}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
