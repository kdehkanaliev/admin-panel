import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FileUpload } from '@/components/FileUpload';
import { Plus, Trash2 } from 'lucide-react';
import type { Game } from '@/lib/api';

const GAME_TYPES = [
  { value: 'match_card', label: 'Match Card' },
  { value: 'odd_one_out', label: 'Odd One Out' },
  { value: 'write_letter', label: 'Write the Letter' },
  { value: 'word_builder', label: 'Word Builder' },
  { value: 'shadow_match', label: 'Shadow Match' },
  { value: 'color_match', label: 'Color Match' },
  { value: 'sort_it', label: 'Sort It' },
  { value: 'group_match', label: 'Group & Match' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

interface GameFormProps {
  initialData?: Game;
  onSubmit: (data: Partial<Game>) => Promise<void>;
  onCancel: () => void;
  isEditing?: boolean;
}

export const GameForm: React.FC<GameFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isEditing = false,
}) => {
  const [type, setType] = useState<Game['type']>(initialData?.type || 'match_card');
  const [difficulty, setDifficulty] = useState<Game['difficulty']>(initialData?.difficulty || 'easy');
  const [points, setPoints] = useState<number>(initialData?.points || 10);
  const [timeLimit, setTimeLimit] = useState<number | undefined>(initialData?.timeLimit);
  const [isActive, setIsActive] = useState<boolean>(initialData?.isActive ?? true);
  const [content, setContent] = useState<any>(initialData?.content || getInitialContent(initialData?.type || 'match_card'));
  const [correctAnswer, setCorrectAnswer] = useState<any>(initialData?.correctAnswer || getInitialCorrectAnswer(initialData?.type || 'match_card'));
  const [feedback, setFeedback] = useState<any>(initialData?.feedback || {});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleTypeChange = (newType: Game['type']) => {
    setType(newType);
    setContent(getInitialContent(newType));
    setCorrectAnswer(getInitialCorrectAnswer(newType));
    setFeedback({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const gameData: Partial<Game> = {
        type,
        difficulty,
        content,
        correctAnswer,
        points,
      };

      if (timeLimit) gameData.timeLimit = timeLimit;
      if (Object.keys(feedback).length > 0) gameData.feedback = feedback;
      gameData.isActive = isActive;

      await onSubmit(gameData);
    } catch (err: any) {
      setError(err.message || 'Failed to save game');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>Configure the game type and settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Game Type *</Label>
              <Select
                id="type"
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as Game['type'])}
                required
                disabled={isEditing}
              >
                {GAME_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="difficulty">Difficulty *</Label>
              <Select
                id="difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Game['difficulty'])}
                required
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="points">Points *</Label>
              <Input
                id="points"
                type="number"
                value={points}
                onChange={(e) => setPoints(parseInt(e.target.value))}
                required
                min="1"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeLimit">Time Limit (seconds)</Label>
              <Input
                id="timeLimit"
                type="number"
                value={timeLimit || ''}
                onChange={(e) => setTimeLimit(e.target.value ? parseInt(e.target.value) : undefined)}
                min="1"
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              id="isActive"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300"
            />
            <Label htmlFor="isActive" className="font-normal cursor-pointer">
              Active (game will be available to users)
            </Label>
          </div>
        </CardContent>
      </Card>

      {renderTypeSpecificForm(type, content, setContent, correctAnswer, setCorrectAnswer, feedback, setFeedback)}

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : isEditing ? 'Update Game' : 'Create Game'}
        </Button>
      </div>
    </form>
  );
};

function getInitialContent(type: Game['type']): any {
  switch (type) {
    case 'match_card':
      return { pairs: [] };
    case 'odd_one_out':
      return { items: [] };
    case 'write_letter':
      return { letter: '', example: '' };
    case 'word_builder':
      return { targetWord: '', image: '', letters: [] };
    case 'shadow_match':
      return { objects: [], shadows: [] };
    case 'color_match':
      return { colors: [], objects: [] };
    case 'sort_it':
      return { categories: [], items: [] };
    case 'group_match':
      return { categories: [], options: [], instruction: '' };
    default:
      return {};
  }
}

function getInitialCorrectAnswer(type: Game['type']): any {
  switch (type) {
    case 'match_card':
    case 'shadow_match':
    case 'color_match':
      return { matches: [] };
    case 'odd_one_out':
      return { oddOneId: null };
    case 'write_letter':
      return { tolerance: 0.8 };
    case 'word_builder':
      return { word: '', order: [] };
    case 'sort_it':
      return {};
    case 'group_match':
      return { answers: [] };
    default:
      return {};
  }
}

function renderTypeSpecificForm(
  type: Game['type'],
  content: any,
  setContent: (c: any) => void,
  correctAnswer: any,
  setCorrectAnswer: (a: any) => void,
  feedback: any,
  setFeedback: (f: any) => void
): JSX.Element {
  switch (type) {
    case 'match_card':
      return <MatchCardForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'odd_one_out':
      return <OddOneOutForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'write_letter':
      return <WriteLetterForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'word_builder':
      return <WordBuilderForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'shadow_match':
      return <ShadowMatchForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'color_match':
      return <ColorMatchForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'sort_it':
      return <SortItForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'group_match':
      return <GroupMatchForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} feedback={feedback} setFeedback={setFeedback} />;
    default:
      return <div>Unknown game type</div>;
  }
}

// Match Card Form Component
const MatchCardForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const addPair = () => {
    const newId = Date.now();
    setContent({
      ...content,
      pairs: [
        ...(content.pairs || []),
        { id: newId, type: 'image', value: '' },
        { id: newId + 1, type: 'word', value: '' },
      ],
    });
    setCorrectAnswer({
      ...correctAnswer,
      matches: [...(correctAnswer.matches || []), [newId, newId + 1]],
    });
  };

  const removePair = (index: number) => {
    const newPairs = [...content.pairs];
    newPairs.splice(index * 2, 2);
    setContent({ ...content, pairs: newPairs });

    const newMatches = [...correctAnswer.matches];
    newMatches.splice(index, 1);
    setCorrectAnswer({ ...correctAnswer, matches: newMatches });
  };

  const updatePair = (index: number, field: 'image' | 'word', value: string) => {
    const newPairs = [...content.pairs];
    const pairIndex = field === 'image' ? index * 2 : index * 2 + 1;
    newPairs[pairIndex] = { ...newPairs[pairIndex], value };
    setContent({ ...content, pairs: newPairs });
  };

  const pairs = content.pairs || [];
  const pairCount = Math.floor(pairs.length / 2);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Match Card Pairs</CardTitle>
            <CardDescription>Create pairs of images and words to match</CardDescription>
          </div>
          <Button type="button" onClick={addPair} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Pair
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {Array.from({ length: pairCount }).map((_, index) => (
          <div key={index} className="p-4 border rounded-lg space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Pair {index + 1}</h4>
              <Button type="button" variant="ghost" size="icon" onClick={() => removePair(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FileUpload
                label="Image *"
                value={pairs[index * 2]?.value}
                onChange={(val) => updatePair(index, 'image', val)}
                accept="image/*"
                id={`pair-${index}-image`}
              />

              <div className="space-y-2">
                <Label htmlFor={`pair-${index}-word`}>Word *</Label>
                <Input
                  id={`pair-${index}-word`}
                  value={pairs[index * 2 + 1]?.value || ''}
                  onChange={(e) => updatePair(index, 'word', e.target.value)}
                  placeholder="e.g., CAT"
                  required
                />
              </div>
            </div>
          </div>
        ))}

        {pairCount === 0 && (
          <p className="text-center text-muted-foreground py-8">No pairs added yet. Click "Add Pair" to start.</p>
        )}
      </CardContent>
    </Card>
  );
};

// Odd One Out Form Component
const OddOneOutForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const addItem = () => {
    const newId = Date.now();
    setContent({
      ...content,
      items: [...(content.items || []), { id: newId, value: '', image: '' }],
    });
  };

  const removeItem = (index: number) => {
    const newItems = [...content.items];
    const removedId = newItems[index].id;
    newItems.splice(index, 1);
    setContent({ ...content, items: newItems });

    if (correctAnswer.oddOneId === removedId) {
      setCorrectAnswer({ oddOneId: null });
    }
  };

  const updateItem = (index: number, field: 'value' | 'image', val: string) => {
    const newItems = [...content.items];
    newItems[index] = { ...newItems[index], [field]: val };
    setContent({ ...content, items: newItems });
  };

  const items = content.items || [];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Odd One Out Items</CardTitle>
            <CardDescription>Add items and mark which one is the odd one out</CardDescription>
          </div>
          <Button type="button" onClick={addItem} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {items.map((item: any, index: number) => (
          <div key={item.id} className="p-4 border rounded-lg space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h4 className="font-medium">Item {index + 1}</h4>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    id={`odd-${item.id}`}
                    name="oddOne"
                    checked={correctAnswer.oddOneId === item.id}
                    onChange={() => setCorrectAnswer({ oddOneId: item.id })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor={`odd-${item.id}`} className="font-normal cursor-pointer">
                    This is the odd one
                  </Label>
                </div>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={`item-${index}-value`}>Name *</Label>
                <Input
                  id={`item-${index}-value`}
                  value={item.value}
                  onChange={(e) => updateItem(index, 'value', e.target.value)}
                  placeholder="e.g., apple"
                  required
                />
              </div>

              <FileUpload
                label="Image *"
                value={item.image}
                onChange={(val) => updateItem(index, 'image', val)}
                accept="image/*"
                id={`item-${index}-image`}
              />
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <p className="text-center text-muted-foreground py-8">No items added yet. Click "Add Item" to start.</p>
        )}

        {items.length > 0 && !correctAnswer.oddOneId && (
          <p className="text-sm text-amber-600">Please select which item is the odd one out.</p>
        )}
      </CardContent>
    </Card>
  );
};

// Write Letter Form Component
const WriteLetterForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Write Letter Configuration</CardTitle>
        <CardDescription>Configure the letter writing exercise</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="letter">Letter *</Label>
            <Input
              id="letter"
              value={content.letter || ''}
              onChange={(e) => setContent({ ...content, letter: e.target.value.toUpperCase().charAt(0) })}
              placeholder="e.g., A"
              maxLength={1}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tolerance">Tolerance (0-1) *</Label>
            <Input
              id="tolerance"
              type="number"
              step="0.1"
              min="0"
              max="1"
              value={correctAnswer.tolerance || 0.8}
              onChange={(e) => setCorrectAnswer({ ...correctAnswer, tolerance: parseFloat(e.target.value) })}
              required
            />
            <p className="text-xs text-muted-foreground">How accurately the user must draw (0 = loose, 1 = exact)</p>
          </div>
        </div>

        <FileUpload
          label="Example Image"
          value={content.example || ''}
          onChange={(val) => setContent({ ...content, example: val })}
          accept="image/*"
          id="letter-example"
        />
      </CardContent>
    </Card>
  );
};

// Word Builder Form Component
const WordBuilderForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const handleTargetWordChange = (word: string) => {
    const upperWord = word.toUpperCase();
    setContent({ ...content, targetWord: upperWord });
    setCorrectAnswer({
      word: upperWord,
      order: upperWord.split(''),
    });
  };

  const handleLettersChange = (letters: string) => {
    const letterArray = letters.toUpperCase().split('').filter(l => l.trim());
    setContent({ ...content, letters: letterArray });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Word Builder Configuration</CardTitle>
        <CardDescription>Configure the word building game</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="targetWord">Target Word *</Label>
            <Input
              id="targetWord"
              value={content.targetWord || ''}
              onChange={(e) => handleTargetWordChange(e.target.value)}
              placeholder="e.g., CAT"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="letters">Available Letters *</Label>
            <Input
              id="letters"
              value={(content.letters || []).join('')}
              onChange={(e) => handleLettersChange(e.target.value)}
              placeholder="e.g., CATDOG (include distractors)"
              required
            />
            <p className="text-xs text-muted-foreground">Include extra letters as distractors</p>
          </div>
        </div>

        <FileUpload
          label="Target Word Image *"
          value={content.image || ''}
          onChange={(val) => setContent({ ...content, image: val })}
          accept="image/*"
          id="word-image"
        />
      </CardContent>
    </Card>
  );
};

// Shadow Match Form Component
const ShadowMatchForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const addPair = () => {
    const objId = Date.now();
    const shadowId = objId + 1;

    setContent({
      ...content,
      objects: [...(content.objects || []), { id: objId, image: '' }],
      shadows: [...(content.shadows || []), { id: shadowId, image: '' }],
    });

    setCorrectAnswer({
      ...correctAnswer,
      matches: [...(correctAnswer.matches || []), [objId, shadowId]],
    });
  };

  const removePair = (index: number) => {
    const newObjects = [...content.objects];
    const newShadows = [...content.shadows];
    newObjects.splice(index, 1);
    newShadows.splice(index, 1);
    setContent({ ...content, objects: newObjects, shadows: newShadows });

    const newMatches = [...correctAnswer.matches];
    newMatches.splice(index, 1);
    setCorrectAnswer({ ...correctAnswer, matches: newMatches });
  };

  const updateObject = (index: number, value: string) => {
    const newObjects = [...content.objects];
    newObjects[index] = { ...newObjects[index], image: value };
    setContent({ ...content, objects: newObjects });
  };

  const updateShadow = (index: number, value: string) => {
    const newShadows = [...content.shadows];
    newShadows[index] = { ...newShadows[index], image: value };
    setContent({ ...content, shadows: newShadows });
  };

  const objects = content.objects || [];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Shadow Match Pairs</CardTitle>
            <CardDescription>Create pairs of objects and their shadows</CardDescription>
          </div>
          <Button type="button" onClick={addPair} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Pair
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {objects.map((obj: any, index: number) => (
          <div key={obj.id} className="p-4 border rounded-lg space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Pair {index + 1}</h4>
              <Button type="button" variant="ghost" size="icon" onClick={() => removePair(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FileUpload
                label="Object Image *"
                value={obj.image}
                onChange={(val) => updateObject(index, val)}
                accept="image/*"
                id={`shadow-obj-${index}`}
              />

              <FileUpload
                label="Shadow Image *"
                value={content.shadows?.[index]?.image || ''}
                onChange={(val) => updateShadow(index, val)}
                accept="image/*"
                id={`shadow-shadow-${index}`}
              />
            </div>
          </div>
        ))}

        {objects.length === 0 && (
          <p className="text-center text-muted-foreground py-8">No pairs added yet. Click "Add Pair" to start.</p>
        )}
      </CardContent>
    </Card>
  );
};

// Color Match Form Component
const ColorMatchForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const addPair = () => {
    const colorId = Date.now();
    const objectId = `o${colorId}`;

    setContent({
      ...content,
      colors: [...(content.colors || []), { id: colorId, color: '#000000', name: '' }],
      objects: [...(content.objects || []), { id: objectId, image: '' }],
    });

    setCorrectAnswer({
      ...correctAnswer,
      matches: [...(correctAnswer.matches || []), [colorId, objectId]],
    });
  };

  const removePair = (index: number) => {
    const newColors = [...content.colors];
    const newObjects = [...content.objects];
    newColors.splice(index, 1);
    newObjects.splice(index, 1);
    setContent({ ...content, colors: newColors, objects: newObjects });

    const newMatches = [...correctAnswer.matches];
    newMatches.splice(index, 1);
    setCorrectAnswer({ ...correctAnswer, matches: newMatches });
  };

  const updateColor = (index: number, field: 'color' | 'name', value: string) => {
    const newColors = [...content.colors];
    newColors[index] = { ...newColors[index], [field]: value };
    setContent({ ...content, colors: newColors });
  };

  const updateObject = (index: number, value: string) => {
    const newObjects = [...content.objects];
    newObjects[index] = { ...newObjects[index], image: value };
    setContent({ ...content, objects: newObjects });
  };

  const colors = content.colors || [];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Color Match Pairs</CardTitle>
            <CardDescription>Create pairs of colors and matching objects</CardDescription>
          </div>
          <Button type="button" onClick={addPair} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Pair
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {colors.map((color: any, index: number) => (
          <div key={color.id} className="p-4 border rounded-lg space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Pair {index + 1}</h4>
              <Button type="button" variant="ghost" size="icon" onClick={() => removePair(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor={`color-hex-${index}`}>Color *</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    id={`color-hex-${index}`}
                    value={color.color}
                    onChange={(e) => updateColor(index, 'color', e.target.value)}
                    className="w-12 h-10 rounded cursor-pointer"
                  />
                  <Input
                    value={color.color}
                    onChange={(e) => updateColor(index, 'color', e.target.value)}
                    placeholder="#FF0000"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`color-name-${index}`}>Color Name *</Label>
                <Input
                  id={`color-name-${index}`}
                  value={color.name}
                  onChange={(e) => updateColor(index, 'name', e.target.value)}
                  placeholder="e.g., red"
                  required
                />
              </div>

              <FileUpload
                label="Object Image *"
                value={content.objects?.[index]?.image || ''}
                onChange={(val) => updateObject(index, val)}
                accept="image/*"
                id={`color-obj-${index}`}
              />
            </div>
          </div>
        ))}

        {colors.length === 0 && (
          <p className="text-center text-muted-foreground py-8">No pairs added yet. Click "Add Pair" to start.</p>
        )}
      </CardContent>
    </Card>
  );
};

// Sort It Form Component
const SortItForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const addCategory = () => {
    const id = `cat${Date.now()}`;
    setContent({
      ...content,
      categories: [...(content.categories || []), { id, name: '' }],
    });
    setCorrectAnswer({
      ...correctAnswer,
      [id]: [],
    });
  };

  const removeCategory = (index: number) => {
    const newCategories = [...content.categories];
    const catId = newCategories[index].id;
    newCategories.splice(index, 1);
    setContent({ ...content, categories: newCategories });

    const newAnswer = { ...correctAnswer };
    delete newAnswer[catId];
    setCorrectAnswer(newAnswer);
  };

  const updateCategory = (index: number, name: string) => {
    const newCategories = [...content.categories];
    newCategories[index] = { ...newCategories[index], name };
    setContent({ ...content, categories: newCategories });
  };

  const addItem = () => {
    const id = Date.now();
    setContent({
      ...content,
      items: [...(content.items || []), { id, value: '', image: '' }],
    });
  };

  const removeItem = (index: number) => {
    const newItems = [...content.items];
    const itemId = newItems[index].id;
    newItems.splice(index, 1);
    setContent({ ...content, items: newItems });

    // Remove from correct answers
    const newAnswer = { ...correctAnswer };
    Object.keys(newAnswer).forEach(catId => {
      newAnswer[catId] = newAnswer[catId].filter((id: number) => id !== itemId);
    });
    setCorrectAnswer(newAnswer);
  };

  const updateItem = (index: number, field: 'value' | 'image', val: string) => {
    const newItems = [...content.items];
    newItems[index] = { ...newItems[index], [field]: val };
    setContent({ ...content, items: newItems });
  };

  const toggleItemCategory = (itemId: number, catId: string) => {
    const newAnswer = { ...correctAnswer };
    const currentItems = newAnswer[catId] || [];

    if (currentItems.includes(itemId)) {
      newAnswer[catId] = currentItems.filter((id: number) => id !== itemId);
    } else {
      // Remove from other categories
      Object.keys(newAnswer).forEach(key => {
        newAnswer[key] = newAnswer[key].filter((id: number) => id !== itemId);
      });
      newAnswer[catId] = [...currentItems, itemId];
    }

    setCorrectAnswer(newAnswer);
  };

  const categories = content.categories || [];
  const items = content.items || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sort It Configuration</CardTitle>
        <CardDescription>Create categories and items to sort</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Categories</h4>
            <Button type="button" onClick={addCategory} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </div>

          <div className="space-y-3">
            {categories.map((cat: any, index: number) => (
              <div key={cat.id} className="flex items-center gap-2">
                <Input
                  value={cat.name}
                  onChange={(e) => updateCategory(index, e.target.value)}
                  placeholder={`Category ${index + 1} name`}
                  required
                />
                <Button type="button" variant="ghost" size="icon" onClick={() => removeCategory(index)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="text-sm text-muted-foreground">No categories added yet.</p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Items</h4>
            <Button type="button" onClick={addItem} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>

          <div className="space-y-4">
            {items.map((item: any, index: number) => (
              <div key={item.id} className="p-4 border rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="font-medium text-sm">Item {index + 1}</h5>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name *</Label>
                    <Input
                      value={item.value}
                      onChange={(e) => updateItem(index, 'value', e.target.value)}
                      placeholder="e.g., apple"
                      required
                    />
                  </div>

                  <FileUpload
                    label="Image *"
                    value={item.image}
                    onChange={(val) => updateItem(index, 'image', val)}
                    accept="image/*"
                    id={`item-${index}-image`}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Belongs to category:</Label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat: any) => (
                      <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name={`item-${item.id}-category`}
                          checked={(correctAnswer[cat.id] || []).includes(item.id)}
                          onChange={() => toggleItemCategory(item.id, cat.id)}
                          className="w-4 h-4"
                        />
                        <span className="text-sm">{cat.name || 'Unnamed'}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            {items.length === 0 && (
              <p className="text-sm text-muted-foreground">No items added yet.</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Group Match Form Component
const GroupMatchForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
  feedback: any;
  setFeedback: (f: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer, feedback, setFeedback }) => {
  const addCategory = () => {
    const id = `cat${Date.now()}`;
    setContent({
      ...content,
      categories: [...(content.categories || []), { id, text: '', imageUrl: '' }],
    });
  };

  const removeCategory = (index: number) => {
    const newCategories = [...content.categories];
    const catId = newCategories[index].id;
    newCategories.splice(index, 1);
    setContent({ ...content, categories: newCategories });

    // Remove from answers
    const newAnswers = correctAnswer.answers?.filter((a: any) => a.categoryId !== catId) || [];
    setCorrectAnswer({ answers: newAnswers });
  };

  const updateCategory = (index: number, field: 'text' | 'imageUrl', val: string) => {
    const newCategories = [...content.categories];
    newCategories[index] = { ...newCategories[index], [field]: val };
    setContent({ ...content, categories: newCategories });
  };

  const addOption = () => {
    const id = `opt${Date.now()}`;
    setContent({
      ...content,
      options: [...(content.options || []), { id, text: '', imageUrl: '', order: null }],
    });
  };

  const removeOption = (index: number) => {
    const newOptions = [...content.options];
    const optId = newOptions[index].id;
    newOptions.splice(index, 1);
    setContent({ ...content, options: newOptions });

    // Remove from answers
    const newAnswers = (correctAnswer.answers || []).map((a: any) => ({
      ...a,
      optionIds: a.optionIds.filter((id: string) => id !== optId),
    }));
    setCorrectAnswer({ answers: newAnswers });

    // Remove from feedback
    const newFeedback = { ...feedback };
    if (newFeedback.incorrectOptions) {
      delete newFeedback.incorrectOptions[optId];
    }
    setFeedback(newFeedback);
  };

  const updateOption = (index: number, field: 'text' | 'imageUrl' | 'order', val: string | number | null) => {
    const newOptions = [...content.options];
    newOptions[index] = { ...newOptions[index], [field]: val };
    setContent({ ...content, options: newOptions });
  };

  const toggleOptionCategory = (optionId: string, categoryId: string) => {
    const answers = correctAnswer.answers || [];
    const categoryAnswer = answers.find((a: any) => a.categoryId === categoryId);

    let newAnswers;
    if (categoryAnswer) {
      const optionIds = categoryAnswer.optionIds || [];
      if (optionIds.includes(optionId)) {
        // Remove
        newAnswers = answers.map((a: any) =>
          a.categoryId === categoryId
            ? { ...a, optionIds: a.optionIds.filter((id: string) => id !== optionId) }
            : a
        ).filter((a: any) => a.optionIds.length > 0);
      } else {
        // Remove from other categories first
        newAnswers = answers.map((a: any) => ({
          ...a,
          optionIds: a.optionIds.filter((id: string) => id !== optionId),
        })).filter((a: any) => a.optionIds.length > 0);

        // Add to this category
        const existingCategory = newAnswers.find((a: any) => a.categoryId === categoryId);
        if (existingCategory) {
          newAnswers = newAnswers.map((a: any) =>
            a.categoryId === categoryId
              ? { ...a, optionIds: [...a.optionIds, optionId] }
              : a
          );
        } else {
          newAnswers = [...newAnswers, { categoryId, optionIds: [optionId] }];
        }
      }
    } else {
      // Remove from all categories first
      newAnswers = answers.map((a: any) => ({
        ...a,
        optionIds: a.optionIds.filter((id: string) => id !== optionId),
      })).filter((a: any) => a.optionIds.length > 0);

      // Add to new category
      newAnswers = [...newAnswers, { categoryId, optionIds: [optionId] }];
    }

    setCorrectAnswer({ answers: newAnswers });
  };

  const isOptionInCategory = (optionId: string, categoryId: string): boolean => {
    const answers = correctAnswer.answers || [];
    const categoryAnswer = answers.find((a: any) => a.categoryId === categoryId);
    return categoryAnswer?.optionIds?.includes(optionId) || false;
  };

  const categories = content.categories || [];
  const options = content.options || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Group Match Configuration</CardTitle>
        <CardDescription>Create categories and options to match</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="instruction">Instruction *</Label>
          <Textarea
            id="instruction"
            value={content.instruction || ''}
            onChange={(e) => setContent({ ...content, instruction: e.target.value })}
            placeholder="e.g., Select the ingredients used to make Plov"
            required
            rows={2}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Categories</h4>
            <Button type="button" onClick={addCategory} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </div>

          <div className="space-y-4">
            {categories.map((cat: any, index: number) => (
              <div key={cat.id} className="p-4 border rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="font-medium text-sm">Category {index + 1}</h5>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeCategory(index)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Text</Label>
                    <Input
                      value={cat.text}
                      onChange={(e) => updateCategory(index, 'text', e.target.value)}
                      placeholder="e.g., Plov"
                    />
                  </div>

                  <FileUpload
                    label="Image (optional)"
                    value={cat.imageUrl}
                    onChange={(val) => updateCategory(index, 'imageUrl', val)}
                    accept="image/*"
                    id={`cat-${index}-image`}
                  />
                </div>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="text-sm text-muted-foreground">No categories added yet.</p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Options</h4>
            <Button type="button" onClick={addOption} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Option
            </Button>
          </div>

          <div className="space-y-4">
            {options.map((opt: any, index: number) => (
              <div key={opt.id} className="p-4 border rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="font-medium text-sm">Option {index + 1}</h5>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeOption(index)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Text</Label>
                    <Input
                      value={opt.text}
                      onChange={(e) => updateOption(index, 'text', e.target.value)}
                      placeholder="e.g., Onion"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Order (optional)</Label>
                    <Input
                      type="number"
                      value={opt.order ?? ''}
                      onChange={(e) => updateOption(index, 'order', e.target.value ? parseInt(e.target.value) : null)}
                      placeholder="e.g., 1"
                      min="1"
                    />
                  </div>

                  <FileUpload
                    label="Image (optional)"
                    value={opt.imageUrl}
                    onChange={(val) => updateOption(index, 'imageUrl', val)}
                    accept="image/*"
                    id={`opt-${index}-image`}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Belongs to categories:</Label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat: any) => (
                      <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isOptionInCategory(opt.id, cat.id)}
                          onChange={() => toggleOptionCategory(opt.id, cat.id)}
                          className="w-4 h-4"
                        />
                        <span className="text-sm">{cat.text || cat.id}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            {options.length === 0 && (
              <p className="text-sm text-muted-foreground">No options added yet.</p>
            )}
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t">
          <h4 className="font-medium">Feedback (Optional)</h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FileUpload
              label="Correct Answer Audio"
              value={feedback.correctAudio || ''}
              onChange={(val) => setFeedback({ ...feedback, correctAudio: val })}
              accept="audio/*"
              id="feedback-correct"
            />

            <FileUpload
              label="Incorrect Answer Audio"
              value={feedback.incorrectAudio || ''}
              onChange={(val) => setFeedback({ ...feedback, incorrectAudio: val })}
              accept="audio/*"
              id="feedback-incorrect"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
