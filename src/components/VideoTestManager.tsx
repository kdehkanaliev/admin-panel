import React, { useState } from 'react';
import type { CourseTest, MultipleChoiceTest } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Plus, Trash2, X } from 'lucide-react';

interface VideoTestManagerProps {
  videoTitle: string;
  tests: CourseTest[];
  onTestsChange: (tests: CourseTest[]) => void;
  onClose: () => void;
}

export const VideoTestManager: React.FC<VideoTestManagerProps> = ({
  videoTitle,
  tests: testsProp,
  onTestsChange,
  onClose,
}) => {
  // Ensure tests is always an array
  const tests = Array.isArray(testsProp) ? testsProp : [];

  const [error, setError] = useState('');

  // Multiple Choice State
  const [mcQuestion, setMcQuestion] = useState('');
  const [mcOptions, setMcOptions] = useState(['', '', '', '']);
  const [mcCorrectAnswer, setMcCorrectAnswer] = useState('');
  const [mcPoints, setMcPoints] = useState(10);


  const handleAddMultipleChoice = () => {
    if (!mcQuestion.trim()) {
      setError('Please enter a question');
      return;
    }

    const filledOptions = mcOptions.filter(opt => opt.trim() !== '');
    if (filledOptions.length < 2) {
      setError('Please provide at least 2 options');
      return;
    }

    if (!mcCorrectAnswer || !filledOptions.includes(mcCorrectAnswer)) {
      setError('Please select a valid correct answer');
      return;
    }

    if (mcPoints <= 0) {
      setError('Points must be greater than 0');
      return;
    }

    const newTest: MultipleChoiceTest = {
      type: 'multiple_choice',
      question: mcQuestion,
      options: filledOptions,
      correct_answer: mcCorrectAnswer,
      points: mcPoints,
    };

    onTestsChange([...tests, newTest]);

    // Reset form
    setMcQuestion('');
    setMcOptions(['', '', '', '']);
    setMcCorrectAnswer('');
    setMcPoints(10);
    setError('');
  };

  const handleDeleteTest = (index: number) => {
    onTestsChange(tests.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Manage Quizzes</h2>
            <p className="text-muted-foreground">Video: {videoTitle}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
              {error}
            </div>
          )}

          {/* Existing Tests */}
          {tests.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Existing Tests ({tests.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {tests.map((test, index) => (
                  <div
                    key={index}
                    className="flex items-start justify-between p-4 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-medium px-2 py-1 bg-primary/10 text-primary rounded">
                          {test.type === 'multiple_choice' ? 'Multiple Choice' : 'Matching'}
                        </span>
                        <span className="text-xs text-muted-foreground">{test.points || 0} points</span>
                      </div>
                      <p className="font-medium mb-2">{test.question || 'No question'}</p>
                      {test.type === 'multiple_choice' && (
                        <div className="text-sm text-muted-foreground">
                          <p>Options: {(test.options || []).join(', ') || 'No options'}</p>
                          <p>Correct: {test.correct_answer || 'Not set'}</p>
                        </div>
                      )}
                      {test.type === 'matching' && (
                        <div className="text-sm text-muted-foreground">
                          <p>{(test.pairs || []).length} pairs</p>
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteTest(index)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Add New Test */}
          <Card>
            <CardHeader>
              <CardTitle>Add New Test</CardTitle>
              <CardDescription>Create a quiz for this video</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-md mb-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Only multiple choice questions are currently supported.
                  Matching questions require backend API support for image uploads.
                </p>
              </div>

              {true && (
                <>
                  <div className="space-y-2">
                    <Label>Question</Label>
                    <Textarea
                      value={mcQuestion}
                      onChange={(e) => setMcQuestion(e.target.value)}
                      placeholder="Enter your question..."
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Options</Label>
                    {mcOptions.map((option, index) => (
                      <Input
                        key={index}
                        value={option}
                        onChange={(e) => {
                          const updated = [...mcOptions];
                          updated[index] = e.target.value;
                          setMcOptions(updated);
                        }}
                        placeholder={`Option ${index + 1}`}
                      />
                    ))}
                  </div>

                  <div className="space-y-2">
                    <Label>Correct Answer</Label>
                    <Select
                      value={mcCorrectAnswer}
                      onChange={(e) => setMcCorrectAnswer(e.target.value)}
                    >
                      <option value="">Select correct answer</option>
                      {mcOptions
                        .filter(opt => opt.trim())
                        .map((option, index) => (
                          <option key={index} value={option}>
                            {option}
                          </option>
                        ))}
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Points</Label>
                    <Input
                      type="number"
                      min="1"
                      value={mcPoints}
                      onChange={(e) => setMcPoints(parseInt(e.target.value))}
                    />
                  </div>

                  <Button onClick={handleAddMultipleChoice} className="w-full">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Test
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="sticky bottom-0 bg-white border-t p-6">
          <Button onClick={onClose} className="w-full">
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
