import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FileUpload } from '@/components/FileUpload';
import { Plus, Trash2, Play, Pause, Volume2, GripVertical, ChevronDown, ChevronUp } from 'lucide-react';
import type { Game } from '@/lib/api';
import { normalizeBase64DataUrl } from '@/utils/fileUpload';

const GAME_TYPES = [
  { value: 'match_card', label: 'Match Card' },
  { value: 'odd_one_out', label: 'Odd One Out' },
  { value: 'write_letter', label: 'Write the Letter' },
  { value: 'word_builder', label: 'Word Builder' },
  { value: 'shadow_match', label: 'Shadow Match' },
  { value: 'color_match', label: 'Color Match' },
  { value: 'sort_it', label: 'Sort It' },
  { value: 'look_and_find', label: 'Look & find' },
  { value: 'matching_pairs', label: 'Matching Pairs' },
  { value: 'squares', label: 'Vocabulary Squares' },
  { value: 'chain_word', label: 'Chain Word' },
  { value: 'true_false', label: 'True or False' },
  { value: 'image_select', label: 'Image Select' },
  { value: 'rolling_select', label: 'Rolling Select' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

interface GameFormProps {
  initialData?: Partial<Game>;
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
  const [name, setName] = useState<string>(initialData?.name || '');
  const [type, setType] = useState<Game['type']>(initialData?.type || 'match_card');
  const [difficulty, setDifficulty] = useState<Game['difficulty']>(initialData?.difficulty || 'easy');
  const [points, setPoints] = useState<number>(initialData?.points || 10);
  const [timeLimit, setTimeLimit] = useState<number | undefined>(initialData?.timeLimit);
  const [isActive, setIsActive] = useState<boolean>(initialData?.isActive ?? true);
  const [random, setRandom] = useState<boolean>(initialData?.random ?? false);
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
      // Sync game name into content.title for types that require it
      const finalContent = (type === 'image_select' || type === 'rolling_select' || type === 'chain_word')
        ? { ...content, title: name }
        : content;

      const gameData: Partial<Game> = {
        name,
        type,
        difficulty,
        content: finalContent,
        correctAnswer,
        points,
      };

      if (timeLimit) gameData.timeLimit = timeLimit;
      if (Object.keys(feedback).length > 0) gameData.feedback = feedback;
      gameData.isActive = isActive;

      // Add random field for games that support shuffling (exclude matching_pairs and match_card)
      if (type !== 'matching_pairs' && type !== 'match_card' && type !== 'chain_word') {
        gameData.random = random;
      }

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
          <div className="space-y-2">
            <Label htmlFor="name">Game Name *</Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Enter a descriptive name for this game"
            />
          </div>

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

          {type !== 'matching_pairs' && type !== 'match_card' && type !== 'chain_word' && (
            <div className="flex items-center space-x-2">
              <input
                id="random"
                type="checkbox"
                checked={random}
                onChange={(e) => setRandom(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <Label htmlFor="random" className="font-normal cursor-pointer">
                Shuffle options (randomize the order of options)
              </Label>
            </div>
          )}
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
      return { words: [] };
    case 'shadow_match':
      return { objects: [], shadows: [] };
    case 'color_match':
      return { colors: [], objects: [] };
    case 'sort_it':
      return { categories: [], items: [] };
    case 'look_and_find':
      return { categories: [], options: [], instruction: '' };
    case 'matching_pairs':
      return {
        grid: Array(4).fill(null).map(() => Array(4).fill(null)),
        cards: [],
        cardBackImage: '',
        flipDuration: 2000,
      };
    case 'squares':
      return {
        gridSize: { rows: 4, cols: 4 },
        grid: Array(4).fill(null).map(() => Array(4).fill('')),
        words: [],
        hintColor: '#FF5733',
      };
    case 'chain_word':
      return {
        title: 'Chain Word Game',
        mode: 'ai_word_chain',
        playEndpoint: '/game/play',
        resetEndpoint: '/game/reset',
        requiresSessionId: true,
      };
    case 'true_false':
      return {
        instruction: '',
        items: [],
      };
    case 'image_select':
      return {
        title: '',
        steps: [],
      };
    case 'rolling_select':
      return {
        title: '',
        items: [],
        steps: [],
      };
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
      return { words: [] };
    case 'sort_it':
      return {};
    case 'look_and_find':
      return { answers: [] };
    case 'matching_pairs':
      return { pairs: [] };
    case 'squares':
      return { wordLocations: [] };
    case 'chain_word':
      return { type: 'dynamic' };
    case 'true_false':
      return { totalRequired: 0 };
    case 'image_select':
      return { totalSteps: 0 };
    case 'rolling_select':
      return { totalSteps: 0 };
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
): React.ReactElement {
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
    case 'look_and_find':
      return <GroupMatchForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} feedback={feedback} setFeedback={setFeedback} />;
    case 'matching_pairs':
      return <MatchingPairsForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'squares':
      return <SquaresForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'chain_word':
      return <ChainWordForm content={content} setContent={setContent} />;
    case 'true_false':
      return <TrueFalseForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'image_select':
      return <ImageSelectForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
    case 'rolling_select':
      return <RollingSelectForm content={content} setContent={setContent} correctAnswer={correctAnswer} setCorrectAnswer={setCorrectAnswer} />;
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
        { id: newId + 1, type: 'text', value: '' },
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

  const updatePairItem = (index: number, side: 'left' | 'right', field: 'type' | 'value', value: string) => {
    const newPairs = [...content.pairs];
    const pairIndex = side === 'left' ? index * 2 : index * 2 + 1;

    if (field === 'type') {
      // When changing type, clear the value
      newPairs[pairIndex] = { ...newPairs[pairIndex], type: value, value: '' };
    } else {
      newPairs[pairIndex] = { ...newPairs[pairIndex], value };
    }

    setContent({ ...content, pairs: newPairs });
  };

  const renderPairInput = (pairIndex: number, side: 'left' | 'right', item: any) => {
    const type = item?.type || (side === 'left' ? 'image' : 'text');
    const value = item?.value || '';
    const sideLabel = side === 'left' ? 'Left' : 'Right';

    return (
      <div className="space-y-2">
        <Label htmlFor={`pair-${pairIndex}-${side}-type`}>{sideLabel} Content Type *</Label>
        <Select
          id={`pair-${pairIndex}-${side}-type`}
          value={type}
          onChange={(e) => updatePairItem(pairIndex, side, 'type', e.target.value)}
        >
          <option value="image">Image</option>
          <option value="audio">Audio</option>
          <option value="text">Text</option>
        </Select>

        {type === 'image' && (
          <FileUpload
            label="Upload Image *"
            value={value}
            onChange={(val) => updatePairItem(pairIndex, side, 'value', val)}
            accept="image/*"
            id={`pair-${pairIndex}-${side}-content`}
          />
        )}

        {type === 'audio' && (
          <FileUpload
            label="Upload Audio *"
            value={value}
            onChange={(val) => updatePairItem(pairIndex, side, 'value', val)}
            accept="audio/*"
            id={`pair-${pairIndex}-${side}-content`}
          />
        )}

        {type === 'text' && (
          <div className="space-y-2">
            <Label htmlFor={`pair-${pairIndex}-${side}-text`}>Text Content *</Label>
            <Input
              id={`pair-${pairIndex}-${side}-text`}
              value={value}
              onChange={(e) => updatePairItem(pairIndex, side, 'value', e.target.value)}
              placeholder="Enter text..."
              required
            />
          </div>
        )}
      </div>
    );
  };

  const pairs = content.pairs || [];
  const pairCount = Math.floor(pairs.length / 2);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Match Card Pairs</CardTitle>
            <CardDescription>Create pairs to match - support for image, audio, and text content</CardDescription>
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
              {renderPairInput(index, 'left', pairs[index * 2])}
              {renderPairInput(index, 'right', pairs[index * 2 + 1])}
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
      items: [...(content.items || []), { id: newId, value: '', image: '', audio: '' }],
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

  const updateItem = (index: number, field: 'value' | 'image' | 'audio', val: string) => {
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

            <div className="space-y-4">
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FileUpload
                  label="Image *"
                  value={item.image}
                  onChange={(val) => updateItem(index, 'image', val)}
                  accept="image/*"
                  id={`item-${index}-image`}
                />

                <FileUpload
                  label="Audio (optional)"
                  value={item.audio || ''}
                  onChange={(val) => updateItem(index, 'audio', val)}
                  accept="audio/*"
                  id={`item-${index}-audio`}
                />
              </div>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FileUpload
            label="Example Image"
            value={content.example || ''}
            onChange={(val) => setContent({ ...content, example: val })}
            accept="image/*"
            id="letter-example"
          />

          <FileUpload
            label="Letter Audio (optional)"
            value={content.audio || ''}
            onChange={(val) => setContent({ ...content, audio: val })}
            accept="audio/*"
            id="letter-audio"
          />
        </div>
      </CardContent>
    </Card>
  );
};

// Word Builder Form Component
const WORD_TYPES = [
  { value: 'animals', label: 'Animals' },
  { value: 'fruits', label: 'Fruits' },
  { value: 'colors', label: 'Colors' },
  { value: 'objects', label: 'Objects' },
];

const WordBuilderForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, setCorrectAnswer }) => {
  const words = content.words || [];

  const addWord = () => {
    const newWord = {
      id: Date.now(),
      word: '',
      type: 'animals',
      image: '',
      audio: '',
      letters: [],
    };
    const newWords = [...words, newWord];
    setContent({ ...content, words: newWords });
    updateCorrectAnswer(newWords);
  };

  const removeWord = (index: number) => {
    const newWords = words.filter((_: any, i: number) => i !== index);
    setContent({ ...content, words: newWords });
    updateCorrectAnswer(newWords);
  };

  const updateWord = (index: number, field: string, value: any) => {
    const newWords = [...words];
    newWords[index] = { ...newWords[index], [field]: value };

    // Auto-update letters when word changes
    if (field === 'word') {
      const upperWord = value.toUpperCase();
      newWords[index].word = upperWord;
      newWords[index].letters = upperWord.split('');
    }

    setContent({ ...content, words: newWords });
    updateCorrectAnswer(newWords);
  };

  const updateLetters = (index: number, lettersString: string) => {
    const letterArray = lettersString.toUpperCase().split('').filter((l: string) => l.trim());
    updateWord(index, 'letters', letterArray);
  };

  const updateCorrectAnswer = (wordsList: any[]) => {
    const correctWords = wordsList.map((w: any) => ({
      word: w.word,
      order: w.word.split(''),
    }));
    setCorrectAnswer({ words: correctWords });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Word Builder Configuration</CardTitle>
        <CardDescription>Configure words for the word building game. Players will build words sequentially.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {words.map((word: any, index: number) => (
          <Card key={word.id} className="border-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Word #{index + 1}</CardTitle>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => removeWord(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`word-${word.id}`}>Word *</Label>
                  <Input
                    id={`word-${word.id}`}
                    value={word.word || ''}
                    onChange={(e) => updateWord(index, 'word', e.target.value)}
                    placeholder="e.g., CAT"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`type-${word.id}`}>Category/Type *</Label>
                  <Select
                    id={`type-${word.id}`}
                    value={word.type || 'animals'}
                    onChange={(e) => updateWord(index, 'type', e.target.value)}
                    required
                  >
                    {WORD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`letters-${word.id}`}>Available Letters *</Label>
                <Input
                  id={`letters-${word.id}`}
                  value={(word.letters || []).join('')}
                  onChange={(e) => updateLetters(index, e.target.value)}
                  placeholder="e.g., CATDOG (include distractors)"
                  required
                />
                <p className="text-xs text-muted-foreground">Include extra letters as distractors</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FileUpload
                  label="Word Image *"
                  value={word.image || ''}
                  onChange={(val) => updateWord(index, 'image', val)}
                  accept="image/*"
                  id={`word-image-${word.id}`}
                />

                <FileUpload
                  label="Word Audio (optional)"
                  value={word.audio || ''}
                  onChange={(val) => updateWord(index, 'audio', val)}
                  accept="audio/*"
                  id={`word-audio-${word.id}`}
                />
              </div>
            </CardContent>
          </Card>
        ))}

        <Button type="button" onClick={addWord} className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Add Word
        </Button>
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
      objects: [...(content.objects || []), { id: objId, image: '', audio: '' }],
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

  const updateObject = (index: number, field: 'image' | 'audio', value: string) => {
    const newObjects = [...content.objects];
    newObjects[index] = { ...newObjects[index], [field]: value };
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

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FileUpload
                  label="Object Image *"
                  value={obj.image}
                  onChange={(val) => updateObject(index, 'image', val)}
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

              <FileUpload
                label="Object Audio (optional)"
                value={obj.audio || ''}
                onChange={(val) => updateObject(index, 'audio', val)}
                accept="audio/*"
                id={`shadow-obj-audio-${index}`}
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
      objects: [...(content.objects || []), { id: objectId, image: '', audio: '' }],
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

  const updateObject = (index: number, field: 'image' | 'audio', value: string) => {
    const newObjects = [...content.objects];
    newObjects[index] = { ...newObjects[index], [field]: value };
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

            <div className="space-y-4">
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
                  onChange={(val) => updateObject(index, 'image', val)}
                  accept="image/*"
                  id={`color-obj-${index}`}
                />
              </div>

              <FileUpload
                label="Object Audio (optional)"
                value={content.objects?.[index]?.audio || ''}
                onChange={(val) => updateObject(index, 'audio', val)}
                accept="audio/*"
                id={`color-obj-audio-${index}`}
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

// Category colors for Sort It and Group Match
const CATEGORY_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
];

// Sort It Form Component
const SortItForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const [draggedItemId, setDraggedItemId] = React.useState<number | null>(null);
  const [dragOverCategoryId, setDragOverCategoryId] = React.useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = React.useState<number | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const categoryFileInputRefs = React.useRef<{ [key: string]: HTMLInputElement | null }>({});
  const itemFileInputRefs = React.useRef<{ [key: number]: HTMLInputElement | null }>({});
  const itemAudioInputRefs = React.useRef<{ [key: number]: HTMLInputElement | null }>({});

  const categories = content.categories || [];
  const items = content.items || [];

  // Get category color by index
  const getCategoryColor = (categoryId: string): string => {
    const index = categories.findIndex((c: any) => c.id === categoryId);
    return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  };

  // Get which category an item belongs to
  const getItemCategory = (itemId: number): string | null => {
    for (const catId of Object.keys(correctAnswer)) {
      if ((correctAnswer[catId] || []).includes(itemId)) {
        return catId;
      }
    }
    return null;
  };

  // Count items in a category
  const getItemCountInCategory = (categoryId: string): number => {
    return (correctAnswer[categoryId] || []).length;
  };

  // Count total assigned items
  const getTotalAssignedItems = (): number => {
    let count = 0;
    Object.keys(correctAnswer).forEach(catId => {
      count += (correctAnswer[catId] || []).length;
    });
    return count;
  };

  // Add category
  const addCategory = () => {
    if (categories.length >= 8) {
      alert('Maximum 8 categories allowed');
      return;
    }
    const id = `cat${Date.now()}`;
    setContent({
      ...content,
      categories: [...categories, { id, name: '', image: '' }],
    });
    setCorrectAnswer({
      ...correctAnswer,
      [id]: [],
    });
  };

  // Remove category
  const removeCategory = (categoryId: string) => {
    const newCategories = categories.filter((c: any) => c.id !== categoryId);
    setContent({ ...content, categories: newCategories });

    const newAnswer = { ...correctAnswer };
    delete newAnswer[categoryId];
    setCorrectAnswer(newAnswer);
  };

  // Update category
  const updateCategory = (categoryId: string, field: 'name' | 'image', value: string) => {
    const newCategories = categories.map((c: any) =>
      c.id === categoryId ? { ...c, [field]: value } : c
    );
    setContent({ ...content, categories: newCategories });
  };

  // Handle category image upload
  const handleCategoryImageUpload = (categoryId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const normalized = normalizeBase64DataUrl(reader.result as string, 'image');
      updateCategory(categoryId, 'image', normalized);
    };
    reader.readAsDataURL(file);
  };

  // Add item
  const addItem = () => {
    const id = Date.now();
    setContent({
      ...content,
      items: [...items, { id, value: '', image: '', audio: '' }],
    });
  };

  // Remove item
  const removeItem = (itemId: number) => {
    const newItems = items.filter((i: any) => i.id !== itemId);
    setContent({ ...content, items: newItems });

    // Remove from correct answers
    const newAnswer = { ...correctAnswer };
    Object.keys(newAnswer).forEach(catId => {
      newAnswer[catId] = (newAnswer[catId] || []).filter((id: number) => id !== itemId);
    });
    setCorrectAnswer(newAnswer);

    // Stop audio if playing
    if (playingAudioId === itemId && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingAudioId(null);
    }
  };

  // Update item
  const updateItem = (itemId: number, field: 'value' | 'image' | 'audio', value: string) => {
    const newItems = items.map((i: any) =>
      i.id === itemId ? { ...i, [field]: value } : i
    );
    setContent({ ...content, items: newItems });
  };

  // Handle item image upload
  const handleItemImageUpload = (itemId: number, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const normalized = normalizeBase64DataUrl(reader.result as string, 'image');
      updateItem(itemId, 'image', normalized);
    };
    reader.readAsDataURL(file);
  };

  // Handle item audio upload
  const handleItemAudioUpload = (itemId: number, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const normalized = normalizeBase64DataUrl(reader.result as string, 'audio');
      updateItem(itemId, 'audio', normalized);
    };
    reader.readAsDataURL(file);
  };

  // Toggle audio preview
  const toggleAudioPreview = (itemId: number, audioSrc: string) => {
    if (playingAudioId === itemId) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingAudioId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(audioSrc);
      audio.onended = () => {
        setPlayingAudioId(null);
        audioRef.current = null;
      };
      audio.play();
      audioRef.current = audio;
      setPlayingAudioId(itemId);
    }
  };

  // Assign item to category
  const assignItemToCategory = (itemId: number, categoryId: string) => {
    const newAnswer = { ...correctAnswer };

    // Remove from all categories first
    Object.keys(newAnswer).forEach(catId => {
      newAnswer[catId] = (newAnswer[catId] || []).filter((id: number) => id !== itemId);
    });

    // Add to new category
    if (!newAnswer[categoryId]) {
      newAnswer[categoryId] = [];
    }
    newAnswer[categoryId] = [...newAnswer[categoryId], itemId];

    setCorrectAnswer(newAnswer);
  };

  // Unassign item from category
  const unassignItem = (itemId: number) => {
    const newAnswer = { ...correctAnswer };
    Object.keys(newAnswer).forEach(catId => {
      newAnswer[catId] = (newAnswer[catId] || []).filter((id: number) => id !== itemId);
    });
    setCorrectAnswer(newAnswer);
  };

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, itemId: number) => {
    setDraggedItemId(itemId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedItemId(null);
    setDragOverCategoryId(null);
  };

  const handleDragOver = (e: React.DragEvent, categoryId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverCategoryId(categoryId);
  };

  const handleDragLeave = () => {
    setDragOverCategoryId(null);
  };

  const handleDrop = (e: React.DragEvent, categoryId: string) => {
    e.preventDefault();
    if (draggedItemId !== null) {
      assignItemToCategory(draggedItemId, categoryId);
    }
    setDraggedItemId(null);
    setDragOverCategoryId(null);
  };

  const totalAssigned = getTotalAssignedItems();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Sort It Configuration</CardTitle>
            <CardDescription>Create categories and drag items to sort them</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Bar */}
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className={categories.length >= 2 ? 'text-green-600' : 'text-muted-foreground'}>
            Categories: {categories.length}
          </span>
          <span className={items.length > 0 ? 'text-green-600' : 'text-muted-foreground'}>
            Items: {items.length}
          </span>
          <span className={totalAssigned === items.length && items.length > 0 ? 'text-green-600' : 'text-amber-600'}>
            Assigned: {totalAssigned}/{items.length}
          </span>
        </div>

        {/* Categories Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Categories (Drop Zones)</h4>
            <Button type="button" onClick={addCategory} size="sm" disabled={categories.length >= 8}>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map((cat: any, index: number) => {
              const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
              const itemCount = getItemCountInCategory(cat.id);
              const isDragOver = dragOverCategoryId === cat.id;

              return (
                <div
                  key={cat.id}
                  onDragOver={(e) => handleDragOver(e, cat.id)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, cat.id)}
                  className={`
                    relative p-3 border-2 rounded-lg transition-all duration-200
                    ${isDragOver ? 'border-solid scale-105 shadow-lg' : 'border-dashed'}
                    ${cat.image ? 'bg-gray-50' : 'bg-gray-100'}
                  `}
                  style={{ borderColor: color }}
                >
                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={() => removeCategory(cat.id)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 z-10"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>

                  {/* Category Image */}
                  <div
                    onClick={() => categoryFileInputRefs.current[cat.id]?.click()}
                    className="aspect-square mb-2 rounded-lg overflow-hidden cursor-pointer border-2 border-dashed border-gray-300 hover:border-gray-400 flex items-center justify-center bg-white"
                  >
                    {cat.image ? (
                      <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                    ) : (
                      <Plus className="h-8 w-8 text-gray-400" />
                    )}
                  </div>
                  <input
                    ref={(el) => { categoryFileInputRefs.current[cat.id] = el; }}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleCategoryImageUpload(cat.id, file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {/* Category Name */}
                  <Input
                    value={cat.name}
                    onChange={(e) => updateCategory(cat.id, 'name', e.target.value)}
                    placeholder="Category name"
                    className="text-center text-sm mb-2"
                  />

                  {/* Item count & color indicator */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{itemCount} items</span>
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}

            {categories.length === 0 && (
              <div className="col-span-full text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                No categories added yet. Click "Add Category" to start.
              </div>
            )}
          </div>
        </div>

        {/* Items Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Items (Drag to Categories)</h4>
            <Button type="button" onClick={addItem} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {items.map((item: any) => {
              const categoryId = getItemCategory(item.id);
              const categoryColor = categoryId ? getCategoryColor(categoryId) : null;
              const isDragging = draggedItemId === item.id;

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item.id)}
                  onDragEnd={handleDragEnd}
                  className={`
                    relative p-2 border-2 rounded-lg cursor-grab active:cursor-grabbing
                    transition-all duration-200 bg-white
                    ${isDragging ? 'opacity-50 scale-95' : 'hover:shadow-md'}
                    ${categoryColor ? 'border-solid' : 'border-dashed border-gray-300'}
                  `}
                  style={categoryColor ? { borderColor: categoryColor } : undefined}
                >
                  {/* Category color badge */}
                  {categoryColor && (
                    <div
                      className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: categoryColor }}
                    />
                  )}

                  {/* Drag handle */}
                  <div className="absolute top-1 right-1 text-gray-400">
                    <GripVertical className="h-3 w-3" />
                  </div>

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(item.id);
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600 z-10"
                  >
                    ×
                  </button>

                  {/* Item Image */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      itemFileInputRefs.current[item.id]?.click();
                    }}
                    className="aspect-square mb-2 rounded overflow-hidden cursor-pointer border border-dashed border-gray-200 hover:border-gray-300 flex items-center justify-center bg-gray-50"
                  >
                    {item.image ? (
                      <img src={item.image} alt={item.value} className="w-full h-full object-cover" />
                    ) : (
                      <Plus className="h-6 w-6 text-gray-400" />
                    )}
                  </div>
                  <input
                    ref={(el) => { itemFileInputRefs.current[item.id] = el; }}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleItemImageUpload(item.id, file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {/* Item Name */}
                  <Input
                    value={item.value}
                    onChange={(e) => updateItem(item.id, 'value', e.target.value)}
                    placeholder="Name"
                    className="text-xs text-center mb-1 h-7"
                    onClick={(e) => e.stopPropagation()}
                  />

                  {/* Audio controls */}
                  <div className="flex items-center justify-center gap-1">
                    {item.audio ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleAudioPreview(item.id, item.audio);
                          }}
                          className={`p-1 rounded ${playingAudioId === item.id ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
                        >
                          {playingAudioId === item.id ? (
                            <Pause className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (playingAudioId === item.id && audioRef.current) {
                              audioRef.current.pause();
                              audioRef.current = null;
                              setPlayingAudioId(null);
                            }
                            updateItem(item.id, 'audio', '');
                          }}
                          className="p-1 rounded hover:bg-red-100 text-red-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          itemAudioInputRefs.current[item.id]?.click();
                        }}
                        className="p-1 rounded hover:bg-gray-100 text-gray-400"
                        title="Add audio"
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <input
                    ref={(el) => { itemAudioInputRefs.current[item.id] = el; }}
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleItemAudioUpload(item.id, file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {/* Unassign button */}
                  {categoryId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        unassignItem(item.id);
                      }}
                      className="w-full mt-1 text-xs text-gray-500 hover:text-red-500"
                    >
                      Unassign
                    </button>
                  )}
                </div>
              );
            })}

            {items.length === 0 && (
              <div className="col-span-full text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                No items added yet. Click "Add Item" to start.
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="text-sm text-muted-foreground space-y-1 pt-4 border-t">
          <p>• Click on category/item images to upload</p>
          <p>• Drag items to category zones to assign them</p>
          <p>• Each item can only belong to one category</p>
          <p>• Click the speaker icon to add optional audio to items</p>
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
  const [draggedOptionId, setDraggedOptionId] = React.useState<string | null>(null);
  const [dragOverCategoryId, setDragOverCategoryId] = React.useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = React.useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const categoryFileInputRefs = React.useRef<{ [key: string]: HTMLInputElement | null }>({});
  const optionFileInputRefs = React.useRef<{ [key: string]: HTMLInputElement | null }>({});
  const optionAudioInputRefs = React.useRef<{ [key: string]: HTMLInputElement | null }>({});

  const categories = content.categories || [];
  const options = content.options || [];
  const answers = correctAnswer.answers || [];

  // Get category color by index
  const getCategoryColor = (categoryId: string): string => {
    const index = categories.findIndex((c: any) => c.id === categoryId);
    return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  };

  // Get all categories an option belongs to
  const getOptionCategories = (optionId: string): string[] => {
    const categoryIds: string[] = [];
    answers.forEach((a: any) => {
      if (a.optionIds?.includes(optionId)) {
        categoryIds.push(a.categoryId);
      }
    });
    return categoryIds;
  };

  // Count options in a category
  const getOptionCountInCategory = (categoryId: string): number => {
    const categoryAnswer = answers.find((a: any) => a.categoryId === categoryId);
    return categoryAnswer?.optionIds?.length || 0;
  };

  // Count total assigned options (unique)
  const getTotalAssignedOptions = (): number => {
    const assignedIds = new Set<string>();
    answers.forEach((a: any) => {
      (a.optionIds || []).forEach((id: string) => assignedIds.add(id));
    });
    return assignedIds.size;
  };

  // Add category
  const addCategory = () => {
    if (categories.length >= 8) {
      alert('Maximum 8 categories allowed');
      return;
    }
    const id = `cat${Date.now()}`;
    setContent({
      ...content,
      categories: [...categories, { id, text: '', imageUrl: '' }],
    });
  };

  // Remove category
  const removeCategory = (categoryId: string) => {
    const newCategories = categories.filter((c: any) => c.id !== categoryId);
    setContent({ ...content, categories: newCategories });

    // Remove from answers
    const newAnswers = answers.filter((a: any) => a.categoryId !== categoryId);
    setCorrectAnswer({ answers: newAnswers });
  };

  // Update category
  const updateCategory = (categoryId: string, field: 'text' | 'imageUrl', value: string) => {
    const newCategories = categories.map((c: any) =>
      c.id === categoryId ? { ...c, [field]: value } : c
    );
    setContent({ ...content, categories: newCategories });
  };

  // Handle category image upload
  const handleCategoryImageUpload = (categoryId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const normalized = normalizeBase64DataUrl(reader.result as string, 'image');
      updateCategory(categoryId, 'imageUrl', normalized);
    };
    reader.readAsDataURL(file);
  };

  // Add option
  const addOption = () => {
    const id = `opt${Date.now()}`;
    setContent({
      ...content,
      options: [...options, { id, text: '', imageUrl: '', order: null, audio: '' }],
    });
  };

  // Remove option
  const removeOption = (optionId: string) => {
    const newOptions = options.filter((o: any) => o.id !== optionId);
    setContent({ ...content, options: newOptions });

    // Remove from answers
    const newAnswers = answers.map((a: any) => ({
      ...a,
      optionIds: (a.optionIds || []).filter((id: string) => id !== optionId),
    })).filter((a: any) => a.optionIds.length > 0);
    setCorrectAnswer({ answers: newAnswers });

    // Remove from feedback
    const newFeedback = { ...feedback };
    if (newFeedback.incorrectOptions) {
      delete newFeedback.incorrectOptions[optionId];
    }
    setFeedback(newFeedback);

    // Stop audio if playing
    if (playingAudioId === optionId && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingAudioId(null);
    }
  };

  // Update option
  const updateOption = (optionId: string, field: 'text' | 'imageUrl' | 'order' | 'audio', value: string | number | null) => {
    const newOptions = options.map((o: any) =>
      o.id === optionId ? { ...o, [field]: value } : o
    );
    setContent({ ...content, options: newOptions });
  };

  // Handle option image upload
  const handleOptionImageUpload = (optionId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const normalized = normalizeBase64DataUrl(reader.result as string, 'image');
      updateOption(optionId, 'imageUrl', normalized);
    };
    reader.readAsDataURL(file);
  };

  // Handle option audio upload
  const handleOptionAudioUpload = (optionId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const normalized = normalizeBase64DataUrl(reader.result as string, 'audio');
      updateOption(optionId, 'audio', normalized);
    };
    reader.readAsDataURL(file);
  };

  // Toggle audio preview
  const toggleAudioPreview = (optionId: string, audioSrc: string) => {
    if (playingAudioId === optionId) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingAudioId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(audioSrc);
      audio.onended = () => {
        setPlayingAudioId(null);
        audioRef.current = null;
      };
      audio.play();
      audioRef.current = audio;
      setPlayingAudioId(optionId);
    }
  };

  // Add option to category (without removing from others - multi-category support)
  const addOptionToCategory = (optionId: string, categoryId: string) => {
    const existingAnswer = answers.find((a: any) => a.categoryId === categoryId);

    if (existingAnswer) {
      // Check if already in this category
      if (existingAnswer.optionIds?.includes(optionId)) {
        return; // Already assigned
      }
      // Add to existing category answer
      const newAnswers = answers.map((a: any) =>
        a.categoryId === categoryId
          ? { ...a, optionIds: [...(a.optionIds || []), optionId] }
          : a
      );
      setCorrectAnswer({ answers: newAnswers });
    } else {
      // Create new category answer
      const newAnswers = [...answers, { categoryId, optionIds: [optionId] }];
      setCorrectAnswer({ answers: newAnswers });
    }
  };

  // Remove option from category
  const removeOptionFromCategory = (optionId: string, categoryId: string) => {
    const newAnswers = answers.map((a: any) =>
      a.categoryId === categoryId
        ? { ...a, optionIds: (a.optionIds || []).filter((id: string) => id !== optionId) }
        : a
    ).filter((a: any) => a.optionIds.length > 0);
    setCorrectAnswer({ answers: newAnswers });
  };

  // Unassign option from all categories
  const unassignOption = (optionId: string) => {
    const newAnswers = answers.map((a: any) => ({
      ...a,
      optionIds: (a.optionIds || []).filter((id: string) => id !== optionId),
    })).filter((a: any) => a.optionIds.length > 0);
    setCorrectAnswer({ answers: newAnswers });
  };

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, optionId: string) => {
    setDraggedOptionId(optionId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragEnd = () => {
    setDraggedOptionId(null);
    setDragOverCategoryId(null);
  };

  const handleDragOver = (e: React.DragEvent, categoryId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDragOverCategoryId(categoryId);
  };

  const handleDragLeave = () => {
    setDragOverCategoryId(null);
  };

  const handleDrop = (e: React.DragEvent, categoryId: string) => {
    e.preventDefault();
    if (draggedOptionId !== null) {
      addOptionToCategory(draggedOptionId, categoryId);
    }
    setDraggedOptionId(null);
    setDragOverCategoryId(null);
  };

  const totalAssigned = getTotalAssignedOptions();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Group Match Configuration</CardTitle>
            <CardDescription>Create categories and drag options to match them</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Instruction Field */}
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

        {/* Status Bar */}
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className={categories.length >= 1 ? 'text-green-600' : 'text-muted-foreground'}>
            Categories: {categories.length}
          </span>
          <span className={options.length > 0 ? 'text-green-600' : 'text-muted-foreground'}>
            Options: {options.length}
          </span>
          <span className={totalAssigned === options.length && options.length > 0 ? 'text-green-600' : 'text-amber-600'}>
            Assigned: {totalAssigned}/{options.length}
          </span>
        </div>

        {/* Categories Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Categories (Drop Zones)</h4>
            <Button type="button" onClick={addCategory} size="sm" disabled={categories.length >= 8}>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map((cat: any, index: number) => {
              const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
              const optionCount = getOptionCountInCategory(cat.id);
              const isDragOver = dragOverCategoryId === cat.id;

              return (
                <div
                  key={cat.id}
                  onDragOver={(e) => handleDragOver(e, cat.id)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, cat.id)}
                  className={`
                    relative p-3 border-2 rounded-lg transition-all duration-200
                    ${isDragOver ? 'border-solid scale-105 shadow-lg' : 'border-dashed'}
                    ${cat.imageUrl ? 'bg-gray-50' : 'bg-gray-100'}
                  `}
                  style={{ borderColor: color }}
                >
                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={() => removeCategory(cat.id)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 z-10"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>

                  {/* Category Image */}
                  <div
                    onClick={() => categoryFileInputRefs.current[cat.id]?.click()}
                    className="aspect-square mb-2 rounded-lg overflow-hidden cursor-pointer border-2 border-dashed border-gray-300 hover:border-gray-400 flex items-center justify-center bg-white"
                  >
                    {cat.imageUrl ? (
                      <img src={cat.imageUrl} alt={cat.text} className="w-full h-full object-cover" />
                    ) : (
                      <Plus className="h-8 w-8 text-gray-400" />
                    )}
                  </div>
                  <input
                    ref={(el) => { categoryFileInputRefs.current[cat.id] = el; }}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleCategoryImageUpload(cat.id, file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {/* Category Name */}
                  <Input
                    value={cat.text}
                    onChange={(e) => updateCategory(cat.id, 'text', e.target.value)}
                    placeholder="Category name"
                    className="text-center text-sm mb-2"
                  />

                  {/* Option count & color indicator */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{optionCount} options</span>
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}

            {categories.length === 0 && (
              <div className="col-span-full text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                No categories added yet. Click "Add Category" to start.
              </div>
            )}
          </div>
        </div>

        {/* Options Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Options (Drag to Categories)</h4>
            <Button type="button" onClick={addOption} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Option
            </Button>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {options.map((opt: any) => {
              const optionCategoryIds = getOptionCategories(opt.id);
              const isDragging = draggedOptionId === opt.id;
              const hasCategories = optionCategoryIds.length > 0;

              return (
                <div
                  key={opt.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, opt.id)}
                  onDragEnd={handleDragEnd}
                  className={`
                    relative p-2 border-2 rounded-lg cursor-grab active:cursor-grabbing
                    transition-all duration-200 bg-white
                    ${isDragging ? 'opacity-50 scale-95' : 'hover:shadow-md'}
                    ${hasCategories ? 'border-solid border-gray-400' : 'border-dashed border-gray-300'}
                  `}
                >
                  {/* Category color badges (multiple) */}
                  {optionCategoryIds.length > 0 && (
                    <div className="absolute -top-1.5 -left-1.5 flex -space-x-1">
                      {optionCategoryIds.slice(0, 4).map((catId) => (
                        <div
                          key={catId}
                          className="w-4 h-4 rounded-full border-2 border-white shadow-sm cursor-pointer hover:scale-110"
                          style={{ backgroundColor: getCategoryColor(catId) }}
                          title={`Click to remove from ${categories.find((c: any) => c.id === catId)?.text || 'category'}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeOptionFromCategory(opt.id, catId);
                          }}
                        />
                      ))}
                      {optionCategoryIds.length > 4 && (
                        <div className="w-4 h-4 rounded-full border-2 border-white shadow-sm bg-gray-500 text-white text-[8px] flex items-center justify-center">
                          +{optionCategoryIds.length - 4}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Drag handle */}
                  <div className="absolute top-1 right-1 text-gray-400">
                    <GripVertical className="h-3 w-3" />
                  </div>

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeOption(opt.id);
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600 z-10"
                  >
                    ×
                  </button>

                  {/* Option Image */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      optionFileInputRefs.current[opt.id]?.click();
                    }}
                    className="aspect-square mb-2 rounded overflow-hidden cursor-pointer border border-dashed border-gray-200 hover:border-gray-300 flex items-center justify-center bg-gray-50"
                  >
                    {opt.imageUrl ? (
                      <img src={opt.imageUrl} alt={opt.text} className="w-full h-full object-cover" />
                    ) : (
                      <Plus className="h-6 w-6 text-gray-400" />
                    )}
                  </div>
                  <input
                    ref={(el) => { optionFileInputRefs.current[opt.id] = el; }}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleOptionImageUpload(opt.id, file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {/* Option Name */}
                  <Input
                    value={opt.text}
                    onChange={(e) => updateOption(opt.id, 'text', e.target.value)}
                    placeholder="Name"
                    className="text-xs text-center mb-1 h-7"
                    onClick={(e) => e.stopPropagation()}
                  />

                  {/* Order field */}
                  <Input
                    type="number"
                    value={opt.order ?? ''}
                    onChange={(e) => updateOption(opt.id, 'order', e.target.value ? parseInt(e.target.value) : null)}
                    placeholder="Order"
                    className="text-xs text-center mb-1 h-6"
                    min="1"
                    onClick={(e) => e.stopPropagation()}
                  />

                  {/* Audio controls */}
                  <div className="flex items-center justify-center gap-1">
                    {opt.audio ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleAudioPreview(opt.id, opt.audio);
                          }}
                          className={`p-1 rounded ${playingAudioId === opt.id ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
                        >
                          {playingAudioId === opt.id ? (
                            <Pause className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (playingAudioId === opt.id && audioRef.current) {
                              audioRef.current.pause();
                              audioRef.current = null;
                              setPlayingAudioId(null);
                            }
                            updateOption(opt.id, 'audio', '');
                          }}
                          className="p-1 rounded hover:bg-red-100 text-red-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          optionAudioInputRefs.current[opt.id]?.click();
                        }}
                        className="p-1 rounded hover:bg-gray-100 text-gray-400"
                        title="Add audio"
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <input
                    ref={(el) => { optionAudioInputRefs.current[opt.id] = el; }}
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleOptionAudioUpload(opt.id, file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {/* Unassign button */}
                  {hasCategories && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        unassignOption(opt.id);
                      }}
                      className="w-full mt-1 text-xs text-gray-500 hover:text-red-500"
                    >
                      Unassign all
                    </button>
                  )}
                </div>
              );
            })}

            {options.length === 0 && (
              <div className="col-span-full text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                No options added yet. Click "Add Option" to start.
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="text-sm text-muted-foreground space-y-1 pt-4 border-t">
          <p>• Click on category/option images to upload</p>
          <p>• Drag options to category zones to assign them</p>
          <p>• Options can belong to multiple categories (drag to add)</p>
          <p>• Click color badges on options to remove from that category</p>
          <p>• Click the speaker icon to add optional audio to options</p>
        </div>

        {/* Feedback Section */}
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

// Matching Pairs Form Component
const PAIR_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
];

const MatchingPairsForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const [selectedCell, setSelectedCell] = React.useState<[number, number] | null>(null);
  const [isSelectionMode, setIsSelectionMode] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingCell, setUploadingCell] = React.useState<[number, number] | null>(null);

  const grid: (number | null)[][] = content.grid || Array(4).fill(null).map(() => Array(4).fill(null));
  const cards: { id: number; image: string; name?: string; audio?: string }[] = content.cards || [];
  const [playingAudioId, setPlayingAudioId] = React.useState<number | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  // Pairs can be either old format [[pos1], [pos2]] or new format { id, positions: [[pos1], [pos2]] }
  type PairWithId = { id: number; positions: [number, number][] };
  type LegacyPair = [number, number][];
  const pairs: (PairWithId | LegacyPair)[] = correctAnswer.pairs || [];

  // Count how many times each card appears in the grid
  const getCardCount = (cardId: number): number => {
    let count = 0;
    grid.forEach(row => {
      row.forEach(cell => {
        if (cell === cardId) count++;
      });
    });
    return count;
  };

  // Check if grid is fully filled (16 cells, 8 unique images each appearing twice)
  const isGridComplete = (): boolean => {
    let filledCount = 0;
    grid.forEach(row => {
      row.forEach(cell => {
        if (cell !== null) filledCount++;
      });
    });
    return filledCount === 16;
  };

  // Get card by ID
  const getCard = (cardId: number | null) => {
    if (cardId === null) return null;
    return cards.find(c => c.id === cardId);
  };

  // Find which pair a cell belongs to
  const getPairIndex = (row: number, col: number): number => {
    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i];
      const positions = 'positions' in pair ? pair.positions : pair; // Support both new and old format
      if (positions.some((pos) => pos[0] === row && pos[1] === col)) {
        return i;
      }
    }
    return -1;
  };

  // Handle cell click
  const handleCellClick = (row: number, col: number) => {
    if (isSelectionMode) {
      // In selection mode, handle pair selection
      const cellCardId = grid[row][col];
      if (cellCardId === null) return;

      // Check if this cell is already in a pair
      const existingPairIndex = getPairIndex(row, col);
      if (existingPairIndex !== -1) return; // Already paired, locked

      if (selectedCell === null) {
        // First selection
        setSelectedCell([row, col]);
      } else {
        // Second selection - create pair
        const [prevRow, prevCol] = selectedCell;

        // Can't pair with itself
        if (prevRow === row && prevCol === col) {
          setSelectedCell(null);
          return;
        }

        // Check if same card (matching pair)
        const prevCardId = grid[prevRow][prevCol];
        if (prevCardId === cellCardId) {
          // Valid pair - add to pairs with card ID
          const newPair = { id: cellCardId, positions: [[prevRow, prevCol], [row, col]] };
          const newPairs = [...pairs, newPair];
          setCorrectAnswer({ ...correctAnswer, pairs: newPairs });
        }

        setSelectedCell(null);
      }
    } else {
      // Normal mode - open file upload for this cell
      setUploadingCell([row, col]);
      fileInputRef.current?.click();
    }
  };

  // Handle file upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingCell) return;

    const [row, col] = uploadingCell;

    // Convert to base64
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = normalizeBase64DataUrl(reader.result as string, 'image');
      const fileName = file.name;

      // Check if this image already exists (by name or content)
      let existingCard = cards.find(c => c.name === fileName || c.image === base64);

      if (existingCard) {
        // Check if this card is already used twice
        const count = getCardCount(existingCard.id);
        if (count >= 2) {
          alert('This image is already used twice. Each image can only appear twice in the grid.');
          setUploadingCell(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }

        // Use existing card
        const newGrid = grid.map(r => [...r]);
        newGrid[row][col] = existingCard.id;
        setContent({ ...content, grid: newGrid });
      } else {
        // Create new card
        const newId = Date.now();
        const newCard = { id: newId, image: base64, name: fileName };
        const newCards = [...cards, newCard];
        const newGrid = grid.map(r => [...r]);
        newGrid[row][col] = newId;
        setContent({ ...content, grid: newGrid, cards: newCards });
      }

      setUploadingCell(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  // Auto-detect pairs based on matching card IDs
  const autoDetectPairs = () => {
    const newPairs: { id: number; positions: [number, number][] }[] = [];
    const cardPositions: Map<number, [number, number][]> = new Map();

    // Collect all positions for each card
    grid.forEach((row, rowIdx) => {
      row.forEach((cardId, colIdx) => {
        if (cardId !== null) {
          const positions = cardPositions.get(cardId) || [];
          positions.push([rowIdx, colIdx]);
          cardPositions.set(cardId, positions);
        }
      });
    });

    // Create pairs from positions with card ID
    cardPositions.forEach((positions, cardId) => {
      if (positions.length === 2) {
        newPairs.push({ id: cardId, positions: [positions[0], positions[1]] });
      }
    });

    setCorrectAnswer({ ...correctAnswer, pairs: newPairs });
    setIsSelectionMode(true);
  };

  // Clear all pairs
  const clearPairs = () => {
    setCorrectAnswer({ ...correctAnswer, pairs: [] });
    setSelectedCell(null);
    setIsSelectionMode(false);
  };

  // Clear entire grid
  const clearGrid = () => {
    setContent({
      ...content,
      grid: Array(4).fill(null).map(() => Array(4).fill(null)),
      cards: [],
    });
    setCorrectAnswer({ ...correctAnswer, pairs: [] });
    setSelectedCell(null);
    setIsSelectionMode(false);
  };

  // Remove image from a cell
  const removeFromCell = (row: number, col: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSelectionMode) return;

    const cardId = grid[row][col];
    if (cardId === null) return;

    const newGrid = grid.map(r => [...r]);
    newGrid[row][col] = null;

    // Check if this card is still used elsewhere
    let cardStillUsed = false;
    newGrid.forEach(r => {
      r.forEach(cell => {
        if (cell === cardId) cardStillUsed = true;
      });
    });

    // If card no longer used, remove it
    let newCards = cards;
    if (!cardStillUsed) {
      newCards = cards.filter(c => c.id !== cardId);
    }

    // Remove any pairs involving this cell
    const newPairs = pairs.filter(pair => {
      const positions = 'positions' in pair ? pair.positions : pair; // Support both formats
      return !positions.some((pos) => pos[0] === row && pos[1] === col);
    });

    setContent({ ...content, grid: newGrid, cards: newCards });
    setCorrectAnswer({ ...correctAnswer, pairs: newPairs });
  };

  // Get unique cards that are actually used in the grid
  const getUniqueCardsInGrid = (): { id: number; image: string; name?: string; audio?: string }[] => {
    const usedCardIds = new Set<number>();
    grid.forEach(row => {
      row.forEach(cell => {
        if (cell !== null) usedCardIds.add(cell);
      });
    });
    return cards.filter(card => usedCardIds.has(card.id));
  };

  // Update audio for a card
  const updateCardAudio = (cardId: number, audio: string) => {
    const newCards = cards.map(card =>
      card.id === cardId ? { ...card, audio } : card
    );
    setContent({ ...content, cards: newCards });
  };

  // Handle audio file upload
  const handleAudioUpload = (cardId: number, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = normalizeBase64DataUrl(reader.result as string, 'audio');
      updateCardAudio(cardId, base64);
    };
    reader.readAsDataURL(file);
  };

  // Play/pause audio preview
  const toggleAudioPreview = (cardId: number, audioSrc: string) => {
    if (playingAudioId === cardId) {
      // Stop playing
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingAudioId(null);
    } else {
      // Stop any existing audio
      if (audioRef.current) {
        audioRef.current.pause();
      }
      // Play new audio
      const audio = new Audio(audioSrc);
      audio.onended = () => {
        setPlayingAudioId(null);
        audioRef.current = null;
      };
      audio.play();
      audioRef.current = audio;
      setPlayingAudioId(cardId);
    }
  };

  // Remove audio from a card
  const removeCardAudio = (cardId: number) => {
    if (playingAudioId === cardId && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingAudioId(null);
    }
    updateCardAudio(cardId, '');
  };

  const uniqueCardsInGrid = getUniqueCardsInGrid();
  const cardsWithoutAudio = uniqueCardsInGrid.filter(card => !card.audio);

  const filledCells = grid.flat().filter(c => c !== null).length;
  const uniqueCards = new Set(grid.flat().filter(c => c !== null)).size;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Matching Pairs Grid</CardTitle>
            <CardDescription>
              Create a 4x4 grid with 8 unique images (each appearing twice)
            </CardDescription>
          </div>
          <div className="flex gap-2">
            {isGridComplete() && !isSelectionMode && (
              <Button type="button" onClick={autoDetectPairs} size="sm" variant="default">
                Auto-Detect Pairs
              </Button>
            )}
            {pairs.length > 0 && (
              <Button type="button" onClick={clearPairs} size="sm" variant="outline">
                Clear Pairs
              </Button>
            )}
            <Button type="button" onClick={clearGrid} size="sm" variant="destructive">
              Clear Grid
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status */}
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className={filledCells === 16 ? 'text-green-600' : 'text-muted-foreground'}>
            Cells filled: {filledCells}/16
          </span>
          <span className={uniqueCards === 8 ? 'text-green-600' : 'text-muted-foreground'}>
            Unique images: {uniqueCards}/8
          </span>
          <span className={pairs.length === 8 ? 'text-green-600' : 'text-muted-foreground'}>
            Pairs matched: {pairs.length}/8
          </span>
          <span className={uniqueCardsInGrid.length > 0 && cardsWithoutAudio.length === 0 ? 'text-green-600' : 'text-muted-foreground'}>
            Audio: {uniqueCardsInGrid.length - cardsWithoutAudio.length}/{uniqueCardsInGrid.length}
          </span>
          {isSelectionMode && (
            <span className="text-blue-600 font-medium">Selection Mode Active</span>
          )}
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* 4x4 Grid */}
        <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
          {grid.map((row, rowIdx) =>
            row.map((cardId, colIdx) => {
              const card = getCard(cardId);
              const pairIndex = getPairIndex(rowIdx, colIdx);
              const isSelected = selectedCell && selectedCell[0] === rowIdx && selectedCell[1] === colIdx;
              const borderColor = pairIndex !== -1 ? PAIR_COLORS[pairIndex % PAIR_COLORS.length] : undefined;

              return (
                <div
                  key={`${rowIdx}-${colIdx}`}
                  onClick={() => handleCellClick(rowIdx, colIdx)}
                  className={`
                    relative aspect-square border-2 rounded-lg cursor-pointer
                    flex items-center justify-center overflow-hidden
                    transition-all duration-200
                    ${card ? 'bg-gray-100' : 'bg-gray-50 hover:bg-gray-100'}
                    ${isSelected ? 'ring-4 ring-blue-500' : ''}
                    ${pairIndex !== -1 ? 'border-4' : 'border-dashed border-gray-300'}
                  `}
                  style={borderColor ? { borderColor } : undefined}
                >
                  {card ? (
                    <>
                      <img
                        src={card.image}
                        alt={card.name || 'Card'}
                        className="w-full h-full object-cover"
                      />
                      {!isSelectionMode && (
                        <button
                          type="button"
                          onClick={(e) => removeFromCell(rowIdx, colIdx, e)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                        >
                          ×
                        </button>
                      )}
                      {pairIndex !== -1 && (
                        <div
                          className="absolute bottom-1 left-1 w-4 h-4 rounded-full text-white text-xs flex items-center justify-center font-bold"
                          style={{ backgroundColor: borderColor }}
                        >
                          {pairIndex + 1}
                        </div>
                      )}
                    </>
                  ) : (
                    <Plus className="h-8 w-8 text-gray-400" />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Instructions */}
        <div className="text-sm text-muted-foreground space-y-1">
          {!isSelectionMode ? (
            <>
              <p>• Click on empty cells to add images</p>
              <p>• Each image can appear exactly twice (for matching)</p>
              <p>• Click "Auto-Detect Pairs" when grid is complete to automatically match pairs</p>
            </>
          ) : (
            <>
              <p>• Pairs are auto-detected based on matching images</p>
              <p>• Each pair is shown with a unique colored border</p>
              <p>• Click "Clear Pairs" to reset pair detection</p>
            </>
          )}
        </div>

        {/* Card Back Image */}
        <div className="pt-4 border-t space-y-4">
          <FileUpload
            label="Card Back Image *"
            value={content.cardBackImage || ''}
            onChange={(val) => setContent({ ...content, cardBackImage: val })}
            accept="image/*"
            id="card-back-image"
          />

          {content.cardBackImage && (
            <div className="space-y-2">
              <Label>Card Back Preview</Label>
              <div className="rounded-lg border-2 border-dashed border-gray-300 p-4 bg-gray-50">
                <div className="flex justify-center">
                  <div className="w-32 h-32 rounded-lg overflow-hidden shadow-md border-2 border-gray-400">
                    <img
                      src={content.cardBackImage}
                      alt="Card back preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <p className="text-xs text-center text-muted-foreground mt-2">
                  This image will be shown on the back of all cards
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Flip Duration */}
        <div className="space-y-2">
          <Label htmlFor="flipDuration">Flip Duration (milliseconds)</Label>
          <Input
            id="flipDuration"
            type="number"
            min="500"
            max="5000"
            step="100"
            value={content.flipDuration || 2000}
            onChange={(e) => setContent({ ...content, flipDuration: parseInt(e.target.value) })}
          />
          <p className="text-xs text-muted-foreground">
            How long cards stay visible before flipping back (500-5000ms)
          </p>
        </div>

        {/* Card Audio Section */}
        {uniqueCardsInGrid.length > 0 && (
          <div className="pt-4 border-t space-y-4">
            <div>
              <h4 className="font-medium flex items-center gap-2">
                <Volume2 className="h-4 w-4" />
                Card Audio
              </h4>
              <p className="text-sm text-muted-foreground mt-1">
                Upload audio for each unique card. Audio will play when users click the card.
              </p>
              {cardsWithoutAudio.length > 0 && (
                <p className="text-sm text-amber-600 mt-1">
                  {cardsWithoutAudio.length} of {uniqueCardsInGrid.length} cards missing audio
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {uniqueCardsInGrid.map((card, index) => (
                <div
                  key={card.id}
                  className={`p-3 border rounded-lg space-y-3 ${
                    card.audio ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'
                  }`}
                >
                  {/* Card Preview */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded overflow-hidden shrink-0 border">
                      <img
                        src={card.image}
                        alt={card.name || `Card ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {card.name || `Card ${index + 1}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {card.audio ? 'Audio uploaded' : 'No audio'}
                      </p>
                    </div>
                  </div>

                  {/* Audio Upload / Preview */}
                  {card.audio ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={playingAudioId === card.id ? 'default' : 'outline'}
                        onClick={() => toggleAudioPreview(card.id, card.audio!)}
                        className="flex-1"
                      >
                        {playingAudioId === card.id ? (
                          <>
                            <Pause className="h-3 w-3 mr-1" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 mr-1" />
                            Play
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeCardAudio(card.id)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleAudioUpload(card.id, file);
                          e.target.value = '';
                        }}
                        className="hidden"
                        id={`audio-upload-${card.id}`}
                      />
                      <label
                        htmlFor={`audio-upload-${card.id}`}
                        className="flex items-center justify-center gap-2 w-full px-3 py-2 text-sm border-2 border-dashed border-gray-300 rounded-md cursor-pointer hover:border-gray-400 hover:bg-gray-50 transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                        Upload Audio
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Squares Form Component
const SquaresForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, correctAnswer, setCorrectAnswer }) => {
  const [selectedWord, setSelectedWord] = React.useState<number | null>(null);
  const [selectedPath, setSelectedPath] = React.useState<[number, number][]>([]);
  const [playingAudioId, setPlayingAudioId] = React.useState<number | null>(null);
  const [collapsedWords, setCollapsedWords] = React.useState<Set<number>>(new Set());
  const [lastAddedWordId, setLastAddedWordId] = React.useState<number | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const wordRefsMap = React.useRef<Map<number, HTMLDivElement>>(new Map());

  const gridSize = content.gridSize || { rows: 4, cols: 4 };
  const grid: string[][] = content.grid || Array(gridSize.rows).fill(null).map(() => Array(gridSize.cols).fill(''));
  const words: { id: number; text: string; image: string; audio?: string }[] = content.words || [];
  const hintColor = content.hintColor || '#FF5733';
  const wordLocations: { wordId: number; path: [number, number][] }[] = correctAnswer.wordLocations || [];

  // Handle grid size change
  const handleGridSizeChange = (dimension: 'rows' | 'cols', value: number) => {
    const newSize = { ...gridSize, [dimension]: value };
    const newGrid = Array(newSize.rows).fill(null).map((_, i) =>
      Array(newSize.cols).fill(null).map((_, j) =>
        (i < grid.length && j < grid[0]?.length) ? grid[i][j] : ''
      )
    );
    setContent({ ...content, gridSize: newSize, grid: newGrid });
  };

  const [editingCell, setEditingCell] = React.useState<[number, number] | null>(null);
  const [editValue, setEditValue] = React.useState('');
  const editInputRef = React.useRef<HTMLInputElement>(null);

  // Handle grid cell change
  const handleCellChange = (row: number, col: number, value: string) => {
    const newGrid = grid.map((r, i) =>
      r.map((c, j) => (i === row && j === col) ? value.toUpperCase().slice(0, 1) : c)
    );
    setContent({ ...content, grid: newGrid });
  };

  // Handle cell click
  const handleCellClick = (row: number, col: number) => {
    if (selectedWord !== null) {
      // Path selection mode
      const cellIndex = selectedPath.findIndex(([r, c]) => r === row && c === col);

      if (cellIndex !== -1) {
        // Remove cell and all cells after it
        setSelectedPath(selectedPath.slice(0, cellIndex));
      } else {
        // Add cell to path
        setSelectedPath([...selectedPath, [row, col]]);
      }
    } else {
      // Edit mode - open inline editor
      setEditingCell([row, col]);
      setEditValue(grid[row][col]);
      setTimeout(() => editInputRef.current?.focus(), 0);
    }
  };

  // Save cell edit
  const saveCellEdit = () => {
    if (editingCell) {
      handleCellChange(editingCell[0], editingCell[1], editValue);
      setEditingCell(null);
      setEditValue('');
    }
  };

  // Handle edit input key press
  const handleEditKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveCellEdit();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setEditValue('');
    }
  };

  // Save current path
  const savePath = () => {
    if (selectedWord === null || selectedPath.length === 0) return;

    const existingIndex = wordLocations.findIndex(wl => wl.wordId === selectedWord);
    const newWordLocation = { wordId: selectedWord, path: selectedPath };

    let newWordLocations;
    if (existingIndex !== -1) {
      newWordLocations = wordLocations.map((wl, i) => i === existingIndex ? newWordLocation : wl);
    } else {
      newWordLocations = [...wordLocations, newWordLocation];
    }

    setCorrectAnswer({ ...correctAnswer, wordLocations: newWordLocations });
    setSelectedWord(null);
    setSelectedPath([]);
  };

  // Cancel path selection
  const cancelPath = () => {
    setSelectedWord(null);
    setSelectedPath([]);
  };

  // Add word
  const addWord = () => {
    const newWordId = Date.now();
    const newWord = {
      id: newWordId,
      text: '',
      image: '',
      audio: '',
    };
    setContent({ ...content, words: [...words, newWord] });
    setLastAddedWordId(newWordId);
  };

  // Remove word
  const removeWord = (id: number) => {
    setContent({ ...content, words: words.filter(w => w.id !== id) });
    // Also remove from word locations
    setCorrectAnswer({
      ...correctAnswer,
      wordLocations: wordLocations.filter(wl => wl.wordId !== id)
    });
  };

  // Update word
  const updateWord = (id: number, field: string, value: any) => {
    setContent({
      ...content,
      words: words.map(w => w.id === id ? { ...w, [field]: value } : w)
    });
  };

  // Toggle word collapse
  const toggleWordCollapse = (wordId: number) => {
    const newCollapsed = new Set(collapsedWords);
    if (newCollapsed.has(wordId)) {
      newCollapsed.delete(wordId);
    } else {
      newCollapsed.add(wordId);
    }
    setCollapsedWords(newCollapsed);
  };

  // Scroll to grid
  const scrollToGrid = () => {
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Scroll to newly added word
  React.useEffect(() => {
    if (lastAddedWordId !== null) {
      const wordElement = wordRefsMap.current.get(lastAddedWordId);
      if (wordElement) {
        wordElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setLastAddedWordId(null);
      }
    }
  }, [lastAddedWordId, words]);

  // Handle file upload
  const handleFileUpload = (wordId: number, field: 'image' | 'audio', base64: string) => {
    updateWord(wordId, field, base64);
  };

  // Play/pause audio
  const toggleAudio = (wordId: number, audioUrl: string) => {
    if (playingAudioId === wordId) {
      audioRef.current?.pause();
      setPlayingAudioId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.play();
      setPlayingAudioId(wordId);
      audio.onended = () => setPlayingAudioId(null);
    }
  };

  // Get path for a word
  const getWordPath = (wordId: number): [number, number][] => {
    return wordLocations.find(wl => wl.wordId === wordId)?.path || [];
  };

  // Check if cell is in selected path
  const isInPath = (row: number, col: number): boolean => {
    return selectedPath.some(([r, c]) => r === row && c === col);
  };

  // Check if cell is in any saved path - returns array of all word indices
  const isInSavedPath = (row: number, col: number): number[] => {
    const indices: number[] = [];
    for (let i = 0; i < wordLocations.length; i++) {
      if (wordLocations[i].path.some(([r, c]) => r === row && c === col)) {
        indices.push(i);
      }
    }
    return indices;
  };

  // Get position of cell in a specific word's path (0-indexed)
  const getCellPositionInWord = (row: number, col: number, wordIndex: number): number => {
    if (wordIndex >= wordLocations.length) return -1;
    const path = wordLocations[wordIndex].path;
    return path.findIndex(([r, c]) => r === row && c === col);
  };

  const pairColors = [
    '#ef4444', // red
    '#f97316', // orange
    '#eab308', // yellow
    '#22c55e', // green
    '#06b6d4', // cyan
    '#3b82f6', // blue
    '#8b5cf6', // violet
    '#ec4899', // pink
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vocabulary Squares Configuration</CardTitle>
        <CardDescription>
          Configure the grid, add words, and mark their positions in the grid
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Grid Size Configuration */}
        <div className="space-y-2 border-t pt-4">
          <label className="text-sm font-medium">Grid Size</label>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-xs text-gray-500">Rows</label>
              <input
                type="number"
                min="3"
                max="10"
                value={gridSize.rows}
                onChange={(e) => handleGridSizeChange('rows', parseInt(e.target.value) || 4)}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs text-gray-500">Columns</label>
              <input
                type="number"
                min="3"
                max="10"
                value={gridSize.cols}
                onChange={(e) => handleGridSizeChange('cols', parseInt(e.target.value) || 4)}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
          </div>
        </div>

        {/* Grid Display and Edit */}
        <div ref={gridRef} className="space-y-2 border-t pt-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Grid ({gridSize.rows}x{gridSize.cols})</label>
            <div className="text-xs text-gray-500 space-x-4">
              <span>Letters: {grid.flat().filter(c => c !== '').length}/{gridSize.rows * gridSize.cols}</span>
              <span>Words: {words.length}</span>
              <span className={wordLocations.length === words.length && words.length > 0 ? 'text-green-600 font-medium' : 'text-orange-600'}>
                Paths: {wordLocations.length}/{words.length}
              </span>
            </div>
          </div>

          {/* Instructions */}
          <div className="text-sm text-muted-foreground space-y-1">
            {selectedWord === null ? (
              <>
                <p>• Click empty cells to add letters</p>
                <p>• Fill the grid with letters to hide words</p>
                <p>• Click "Mark Path" on a word to define its location in the grid</p>
              </>
            ) : (
              <>
                <p>• Click cells in order to mark the word path</p>
                <p>• Click a selected cell to remove it and all cells after it</p>
                <p>• Click "Save Path" when done or "Cancel" to abort</p>
              </>
            )}
          </div>
          <div
            className="inline-grid gap-2 p-4 bg-gray-50 rounded"
            style={{
              gridTemplateColumns: `repeat(${gridSize.cols}, minmax(0, 1fr))`,
            }}
          >
            {grid.map((row, i) => (
              row.map((cell, j) => {
                const inPath = isInPath(i, j);
                const savedPathIndices = isInSavedPath(i, j);
                const hasSavedPaths = savedPathIndices.length > 0;
                const isEditing = editingCell && editingCell[0] === i && editingCell[1] === j;

                // Get tooltip text showing all words using this cell
                const tooltipText = savedPathIndices.length > 0
                  ? savedPathIndices.map(idx => {
                      const word = words.find(w => w.id === wordLocations[idx].wordId);
                      const position = getCellPositionInWord(i, j, idx);
                      return `${word?.text || 'Word'} (pos ${position + 1})`;
                    }).join(', ')
                  : '';

                return (
                  <div
                    key={`${i}-${j}`}
                    onClick={() => !isEditing && handleCellClick(i, j)}
                    className={`
                      relative w-12 h-12 text-center text-lg font-bold rounded uppercase
                      flex items-center justify-center cursor-pointer
                      transition-all duration-200
                      ${inPath ? 'bg-blue-100 border-4 border-blue-500' : 'bg-gray-50'}
                      ${hasSavedPaths && !inPath ? 'bg-gray-100 border-4' : 'border-2'}
                      ${!inPath && !hasSavedPaths && !isEditing ? 'hover:bg-gray-100' : ''}
                      ${!inPath && !hasSavedPaths && !isEditing ? 'border-dashed border-gray-300' : ''}
                    `}
                    style={hasSavedPaths && !inPath && savedPathIndices.length === 1
                      ? { borderColor: pairColors[savedPathIndices[0] % pairColors.length] }
                      : hasSavedPaths && !inPath && savedPathIndices.length > 1
                      ? {
                          borderWidth: '4px',
                          borderStyle: 'solid',
                          borderImage: `linear-gradient(135deg, ${savedPathIndices.map((idx, i) =>
                            `${pairColors[idx % pairColors.length]} ${i * (100 / savedPathIndices.length)}%, ${pairColors[idx % pairColors.length]} ${(i + 1) * (100 / savedPathIndices.length)}%`
                          ).join(', ')}) 1`
                        }
                      : undefined
                    }
                    title={tooltipText}
                  >
                    {isEditing ? (
                      <input
                        ref={editInputRef}
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value.toUpperCase().slice(0, 1))}
                        onBlur={saveCellEdit}
                        onKeyDown={handleEditKeyPress}
                        className="w-full h-full text-center text-lg font-bold bg-transparent border-none outline-none uppercase"
                        maxLength={1}
                        autoFocus
                      />
                    ) : (
                      cell || (selectedWord === null && <Plus className="h-6 w-6 text-gray-400" />)
                    )}
                    {inPath && (
                      <div className="absolute bottom-0 right-0 w-4 h-4 bg-blue-500 text-white text-xs flex items-center justify-center font-bold rounded-tl">
                        {selectedPath.findIndex(([r, c]) => r === i && c === j) + 1}
                      </div>
                    )}
                    {/* Show multiple colored indicators when cell is used by multiple words */}
                    {hasSavedPaths && !inPath && (
                      <div className="absolute bottom-0 left-0 flex gap-0.5">
                        {savedPathIndices.slice(0, 4).map((idx, badgeIndex) => {
                          const position = getCellPositionInWord(i, j, idx);
                          return (
                            <div
                              key={idx}
                              className="w-3 h-3 text-white text-[8px] flex items-center justify-center font-bold"
                              style={{
                                backgroundColor: pairColors[idx % pairColors.length],
                                borderRadius: badgeIndex === 0 ? '0 2px 0 0' : '2px'
                              }}
                              title={tooltipText}
                            >
                              {position + 1}
                            </div>
                          );
                        })}
                        {savedPathIndices.length > 4 && (
                          <div className="w-3 h-3 bg-gray-600 text-white text-[6px] flex items-center justify-center font-bold rounded-tr">
                            +{savedPathIndices.length - 4}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            ))}
          </div>
          {selectedWord !== null && (
            <div className="flex gap-2 mt-2">
              <Button type="button" onClick={savePath} size="sm">
                Save Path
              </Button>
              <Button type="button" onClick={cancelPath} variant="outline" size="sm">
                Cancel
              </Button>
              <span className="text-sm text-gray-500 ml-2">
                Selected cells: {selectedPath.length}
              </span>
            </div>
          )}
        </div>

        {/* Words Configuration */}
        <div className="space-y-2 border-t pt-4">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium">Words ({words.length})</label>
            <Button type="button" onClick={addWord} size="sm">
              <Plus className="h-4 w-4 mr-1" /> Add Word
            </Button>
          </div>

          <div className="space-y-4">
            {words.map((word, index) => {
              const wordPath = getWordPath(word.id);
              const hasPath = wordPath.length > 0;
              const isCollapsed = collapsedWords.has(word.id);

              return (
                <div
                  key={word.id}
                  className="border rounded"
                  ref={(el) => {
                    if (el) {
                      wordRefsMap.current.set(word.id, el);
                    } else {
                      wordRefsMap.current.delete(word.id);
                    }
                  }}
                >
                  {/* Word Header */}
                  <div className="flex justify-between items-center p-4 bg-gray-50 cursor-pointer hover:bg-gray-100" onClick={() => toggleWordCollapse(word.id)}>
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="p-0 h-auto hover:bg-transparent"
                      >
                        {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                      </Button>
                      <div>
                        <span className="text-sm font-medium">Word {index + 1}: {word.text || '(empty)'}</span>
                        {hasPath && (
                          <span className="text-xs text-green-600 ml-2">
                            ✓ Path ({wordPath.length} cells)
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeWord(word.id);
                      }}
                      variant="outline"
                      size="sm"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Word Content */}
                  {!isCollapsed && (
                    <div className="p-4 space-y-3">

                  {/* Word Text */}
                  <div>
                    <label className="text-xs text-gray-500">Word Text</label>
                    <input
                      type="text"
                      value={word.text}
                      onChange={(e) => updateWord(word.id, 'text', e.target.value.toUpperCase())}
                      placeholder="Enter word (e.g., APPLE)"
                      className="w-full px-3 py-2 border rounded uppercase"
                    />
                  </div>

                  {/* Image Upload */}
                  <div>
                    <label className="text-xs text-gray-500">Image</label>
                    <FileUpload
                      value={word.image}
                      onChange={(file) => handleFileUpload(word.id, 'image', file)}
                      accept="image/*"
                      label="Upload Image"
                    />
                    {word.image && (
                      <div className="mt-2">
                        <img
                          src={word.image}
                          alt={word.text}
                          className="w-24 h-24 object-cover rounded border"
                        />
                      </div>
                    )}
                  </div>

                  {/* Audio Upload */}
                  <div>
                    <label className="text-xs text-gray-500">Audio (Optional)</label>
                    <FileUpload
                      value={word.audio || ''}
                      onChange={(file) => handleFileUpload(word.id, 'audio', file)}
                      accept="audio/*"
                      label="Upload Audio"
                    />
                    {word.audio && (
                      <Button
                        type="button"
                        onClick={() => toggleAudio(word.id, word.audio!)}
                        variant="outline"
                        size="sm"
                        className="mt-2"
                      >
                        {playingAudioId === word.id ? 'Pause' : 'Play'} Audio
                      </Button>
                    )}
                  </div>

                  {/* Mark Path Button */}
                  <div className="flex gap-2 items-center">
                    <Button
                      type="button"
                      onClick={() => {
                        setSelectedWord(word.id);
                        setSelectedPath(wordPath);
                        scrollToGrid();
                      }}
                      variant={hasPath ? "outline" : "default"}
                      size="sm"
                      disabled={selectedWord !== null && selectedWord !== word.id}
                    >
                      {hasPath ? 'Edit Path' : 'Mark Path'}
                    </Button>
                    {hasPath && (
                      <span className="text-xs text-green-600">
                        Path defined ({wordPath.length} cells)
                      </span>
                    )}
                  </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Hint Color */}
        <div className="space-y-2 border-t pt-4">
          <label className="text-sm font-medium">Hint Color</label>
          
          <div className="flex items-center gap-4">
            <input
              type="color"
              value={hintColor}
              onChange={(e) => setContent({ ...content, hintColor: e.target.value })}
              className="w-12 h-10 border rounded cursor-pointer p-1"
            />
            <div className="text-xs text-gray-500">
              Color used for hints in the game
            </div>
          </div>
        </div>

        {/* Status Summary */}
        <div className="space-y-2 border-t pt-4 bg-gray-50 p-4 rounded">
          <div className="text-sm font-medium">Configuration Status</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>Grid Size: {gridSize.rows}x{gridSize.cols}</div>
            <div>Total Words: {words.length}</div>
            <div>Words with Paths: {wordLocations.length}</div>
            <div className={wordLocations.length === words.length && words.length > 0 ? 'text-green-600' : 'text-orange-600'}>
              {wordLocations.length === words.length && words.length > 0
                ? 'All words configured'
                : 'Some words need paths'}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

type ChainWordContent = {
  title?: string;
  mode?: string;
  playEndpoint?: string;
  resetEndpoint?: string;
  requiresSessionId?: boolean;
};

// Chain Word Form Component
const ChainWordForm: React.FC<{
  content: ChainWordContent;
  setContent: (c: ChainWordContent) => void;
}> = ({ content, setContent }) => {
  const updateField = <K extends keyof ChainWordContent>(
    field: K,
    value: ChainWordContent[K],
  ) => {
    setContent({ ...content, [field]: value });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Chain Word Configuration</CardTitle>
        <CardDescription>
          Configure the dynamic AI word-chain game endpoints used by the backend.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="chain-title">Title *</Label>
            <Input
              id="chain-title"
              value={content.title || ''}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="Chain Word Game"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="chain-mode">Mode *</Label>
            <Input
              id="chain-mode"
              value={content.mode || 'ai_word_chain'}
              onChange={(e) => updateField('mode', e.target.value)}
              placeholder="ai_word_chain"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="chain-play-endpoint">Play Endpoint *</Label>
            <Input
              id="chain-play-endpoint"
              value={content.playEndpoint || ''}
              onChange={(e) => updateField('playEndpoint', e.target.value)}
              placeholder="/game/play"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="chain-reset-endpoint">Reset Endpoint *</Label>
            <Input
              id="chain-reset-endpoint"
              value={content.resetEndpoint || ''}
              onChange={(e) => updateField('resetEndpoint', e.target.value)}
              placeholder="/game/reset"
              required
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <input
            id="chain-requires-session"
            type="checkbox"
            checked={content.requiresSessionId ?? true}
            onChange={(e) => updateField('requiresSessionId', e.target.checked)}
            className="w-4 h-4 rounded border-gray-300"
          />
          <Label htmlFor="chain-requires-session" className="font-normal cursor-pointer">
            Requires session ID
          </Label>
        </div>
      </CardContent>
    </Card>
  );
};

// True or False Form Component
// Rolling Select Form Component
const RollingSelectForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, setCorrectAnswer }) => {
  const items = content.items || [];
  const steps = content.steps || [];

  // Items management
  const addItem = () => {
    const newId = `item_${Date.now()}`;
    const newItems = [...items, { id: newId, word: '', image_url: '', audio_url: '' }];
    setContent({ ...content, items: newItems });
  };

  const removeItem = (index: number) => {
    const removedId = items[index].id;
    const newItems = [...items];
    newItems.splice(index, 1);
    // Remove steps referencing this item
    const newSteps = steps
      .filter((s: any) => s.target_item_id !== removedId)
      .map((s: any, i: number) => ({ ...s, step: i + 1 }));
    setContent({ ...content, items: newItems, steps: newSteps });
    setCorrectAnswer({ totalSteps: newSteps.length });
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setContent({ ...content, items: newItems });
  };

  // Steps management
  const addStep = () => {
    const newStep = { step: steps.length + 1, target_item_id: items.length > 0 ? items[0].id : '' };
    const newSteps = [...steps, newStep];
    setContent({ ...content, steps: newSteps });
    setCorrectAnswer({ totalSteps: newSteps.length });
  };

  const removeStep = (index: number) => {
    const newSteps = [...steps];
    newSteps.splice(index, 1);
    newSteps.forEach((s: any, i: number) => { s.step = i + 1; });
    setContent({ ...content, steps: newSteps });
    setCorrectAnswer({ totalSteps: newSteps.length });
  };

  const updateStep = (index: number, value: string) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], target_item_id: value };
    setContent({ ...content, steps: newSteps });
  };

  React.useEffect(() => {
    setCorrectAnswer({ totalSteps: steps.length });
  }, [steps.length, setCorrectAnswer]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rolling Select (Pick from Queue)</CardTitle>
        <CardDescription>Define items in a scrollable queue and steps that reference them</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Items Pool */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-sm">Items Pool</h4>
              <p className="text-xs text-muted-foreground">Define all items that appear in the rolling queue (min 2)</p>
            </div>
            <Button type="button" onClick={addItem} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>

          {items.map((item: any, index: number) => (
            <div key={item.id} className="p-4 border rounded-lg space-y-3 bg-gray-50">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-sm">Item {index + 1} <span className="text-xs text-muted-foreground font-mono">({item.id})</span></h4>
                <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`item-${index}-word`}>Word *</Label>
                <Input
                  id={`item-${index}-word`}
                  value={item.word}
                  onChange={(e) => updateItem(index, 'word', e.target.value)}
                  placeholder="e.g., apple"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FileUpload
                  label="Image *"
                  value={item.image_url || ''}
                  onChange={(val) => updateItem(index, 'image_url', val)}
                  accept="image/*"
                  id={`item-${index}-image`}
                />
                <FileUpload
                  label="Audio (optional)"
                  value={item.audio_url || ''}
                  onChange={(val) => updateItem(index, 'audio_url', val)}
                  accept="audio/*"
                  id={`item-${index}-audio`}
                />
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <p className="text-center text-muted-foreground py-4 text-sm">No items added yet. Add at least 2 items.</p>
          )}
        </div>

        {/* Steps */}
        <div className="space-y-4 border-t pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-sm">Steps</h4>
              <p className="text-xs text-muted-foreground">Define the order of target items the user must pick</p>
            </div>
            <Button type="button" onClick={addStep} size="sm" disabled={items.length < 2}>
              <Plus className="mr-2 h-4 w-4" />
              Add Step
            </Button>
          </div>

          {steps.map((step: any, index: number) => (
            <div key={index} className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50">
              <span className="text-sm font-medium min-w-[60px]">Step {step.step}</span>
              <Select
                value={step.target_item_id}
                onChange={(e) => updateStep(index, e.target.value)}
                className="flex-1"
              >
                <option value="">Select target item...</option>
                {items.map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {item.word || item.id}
                  </option>
                ))}
              </Select>
              <Button type="button" variant="ghost" size="icon" onClick={() => removeStep(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {steps.length === 0 && items.length >= 2 && (
            <p className="text-center text-muted-foreground py-4 text-sm">No steps added yet. Click "Add Step" to define the sequence.</p>
          )}
        </div>

        {/* Summary */}
        {(items.length > 0 || steps.length > 0) && (
          <div className="border-t pt-4 bg-blue-50 p-4 rounded">
            <div className="text-sm font-medium mb-2">Summary</div>
            <div className="text-xs text-gray-600 space-y-1">
              <div>Total Items: {items.length}</div>
              <div>Total Steps: {steps.length}</div>
              <div>Items: {items.map((i: any) => i.word).filter(Boolean).join(', ') || 'None'}</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Image Select Form Component
const ImageSelectForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, setCorrectAnswer }) => {
  const addStep = () => {
    const steps = content.steps || [];
    const newStep = {
      step: steps.length + 1,
      word: '',
      audio_url: '',
      images: [
        { id: `img_${Date.now()}_1`, url: '', is_correct: true },
        { id: `img_${Date.now()}_2`, url: '', is_correct: false },
        { id: `img_${Date.now()}_3`, url: '', is_correct: false },
        { id: `img_${Date.now()}_4`, url: '', is_correct: false },
      ],
    };
    const newSteps = [...steps, newStep];
    setContent({ ...content, steps: newSteps });
    setCorrectAnswer({ totalSteps: newSteps.length });
  };

  const removeStep = (index: number) => {
    const newSteps = [...content.steps];
    newSteps.splice(index, 1);
    // Re-number steps
    newSteps.forEach((s: any, i: number) => { s.step = i + 1; });
    setContent({ ...content, steps: newSteps });
    setCorrectAnswer({ totalSteps: newSteps.length });
  };

  const updateStep = (index: number, field: string, value: any) => {
    const newSteps = [...content.steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setContent({ ...content, steps: newSteps });
  };

  const updateImage = (stepIndex: number, imageIndex: number, field: string, value: any) => {
    const newSteps = [...content.steps];
    const newImages = [...newSteps[stepIndex].images];
    newImages[imageIndex] = { ...newImages[imageIndex], [field]: value };

    // If setting is_correct to true, set all others to false
    if (field === 'is_correct' && value === true) {
      newImages.forEach((img: any, i: number) => {
        if (i !== imageIndex) img.is_correct = false;
      });
    }

    newSteps[stepIndex] = { ...newSteps[stepIndex], images: newImages };
    setContent({ ...content, steps: newSteps });
  };

  const addImage = (stepIndex: number) => {
    const newSteps = [...content.steps];
    const newImages = [...newSteps[stepIndex].images, { id: `img_${Date.now()}`, url: '', is_correct: false }];
    newSteps[stepIndex] = { ...newSteps[stepIndex], images: newImages };
    setContent({ ...content, steps: newSteps });
  };

  const removeImage = (stepIndex: number, imageIndex: number) => {
    const newSteps = [...content.steps];
    const newImages = [...newSteps[stepIndex].images];
    newImages.splice(imageIndex, 1);
    newSteps[stepIndex] = { ...newSteps[stepIndex], images: newImages };
    setContent({ ...content, steps: newSteps });
  };

  const steps = content.steps || [];

  React.useEffect(() => {
    setCorrectAnswer({ totalSteps: steps.length });
  }, [steps.length, setCorrectAnswer]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Image Select (Word to Image)</CardTitle>
            <CardDescription>Create steps where the user listens to/reads a word and selects the correct image</CardDescription>
          </div>
          <Button type="button" onClick={addStep} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Step
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Steps */}
        {steps.map((step: any, stepIndex: number) => (
          <div key={stepIndex} className="p-4 border rounded-lg space-y-4 bg-gray-50">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Step {step.step}</h4>
              <Button type="button" variant="ghost" size="icon" onClick={() => removeStep(stepIndex)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={`step-${stepIndex}-word`}>Word *</Label>
                <Input
                  id={`step-${stepIndex}-word`}
                  value={step.word}
                  onChange={(e) => updateStep(stepIndex, 'word', e.target.value)}
                  placeholder="e.g., apple"
                  required
                />
              </div>

              <FileUpload
                label="Word Audio (optional)"
                value={step.audio_url || ''}
                onChange={(val) => updateStep(stepIndex, 'audio_url', val)}
                accept="audio/*"
                id={`step-${stepIndex}-audio`}
              />
            </div>

            {/* Images */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Image Options *</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => addImage(stepIndex)}>
                  <Plus className="mr-1 h-3 w-3" />
                  Add Image
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(step.images || []).map((img: any, imgIndex: number) => (
                  <div key={img.id} className={`p-3 border rounded-lg space-y-2 ${img.is_correct ? 'border-green-500 bg-green-50' : 'bg-white'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Image {imgIndex + 1}</span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <input
                            type="radio"
                            id={`step-${stepIndex}-img-${imgIndex}-correct`}
                            name={`step-${stepIndex}-correct`}
                            checked={img.is_correct}
                            onChange={() => updateImage(stepIndex, imgIndex, 'is_correct', true)}
                            className="w-4 h-4"
                          />
                          <Label htmlFor={`step-${stepIndex}-img-${imgIndex}-correct`} className="text-xs font-normal cursor-pointer">
                            Correct
                          </Label>
                        </div>
                        {step.images.length > 2 && (
                          <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeImage(stepIndex, imgIndex)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <FileUpload
                      label="Image *"
                      value={img.url || ''}
                      onChange={(val) => updateImage(stepIndex, imgIndex, 'url', val)}
                      accept="image/*"
                      id={`step-${stepIndex}-img-${imgIndex}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}

        {steps.length === 0 && (
          <p className="text-center text-muted-foreground py-8">No steps added yet. Click "Add Step" to start.</p>
        )}

        {/* Summary */}
        {steps.length > 0 && (
          <div className="border-t pt-4 bg-blue-50 p-4 rounded">
            <div className="text-sm font-medium mb-2">Summary</div>
            <div className="text-xs text-gray-600 space-y-1">
              <div>Total Steps: {steps.length}</div>
              <div>Words: {steps.map((s: any) => s.word).filter(Boolean).join(', ') || 'None'}</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const TrueFalseForm: React.FC<{
  content: any;
  setContent: (c: any) => void;
  correctAnswer: any;
  setCorrectAnswer: (a: any) => void;
}> = ({ content, setContent, setCorrectAnswer }) => {
  const addItem = () => {
    const newId = Date.now();
    setContent({
      ...content,
      items: [...(content.items || []), { id: newId, statement: '', image: '', audio: '', correctAnswer: true }],
    });
  };

  const removeItem = (index: number) => {
    const newItems = [...content.items];
    newItems.splice(index, 1);
    setContent({ ...content, items: newItems });
    setCorrectAnswer({ totalRequired: newItems.length });
  };

  const updateItem = (index: number, field: 'statement' | 'image' | 'audio' | 'correctAnswer', val: any) => {
    const newItems = [...content.items];
    newItems[index] = { ...newItems[index], [field]: val };
    setContent({ ...content, items: newItems });
  };

  const items = content.items || [];

  // Update totalRequired whenever items change
  React.useEffect(() => {
    setCorrectAnswer({ totalRequired: items.length });
  }, [items.length, setCorrectAnswer]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>True or False Statements</CardTitle>
            <CardDescription>Add statements and mark whether they are true or false</CardDescription>
          </div>
          <Button type="button" onClick={addItem} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Statement
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Instruction */}
        <div className="space-y-2">
          <Label htmlFor="instruction">Game Instruction</Label>
          <Input
            id="instruction"
            value={content.instruction || ''}
            onChange={(e) => setContent({ ...content, instruction: e.target.value })}
            placeholder="e.g., Decide if the statements are true or false"
          />
        </div>

        {/* Items */}
        {items.map((item: any, index: number) => (
          <div key={item.id} className="p-4 border rounded-lg space-y-4 bg-gray-50">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Statement {index + 1}</h4>
              <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-4">
              {/* Statement */}
              <div className="space-y-2">
                <Label htmlFor={`item-${index}-statement`}>Statement *</Label>
                <Textarea
                  id={`item-${index}-statement`}
                  value={item.statement}
                  onChange={(e) => updateItem(index, 'statement', e.target.value)}
                  placeholder="e.g., A fish can fly in the sky."
                  required
                  rows={3}
                />
              </div>

              {/* Correct Answer */}
              <div className="space-y-2">
                <Label>Correct Answer *</Label>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      id={`item-${index}-true`}
                      name={`item-${index}-answer`}
                      checked={item.correctAnswer === true}
                      onChange={() => updateItem(index, 'correctAnswer', true)}
                      className="w-4 h-4"
                    />
                    <Label htmlFor={`item-${index}-true`} className="font-normal cursor-pointer">
                      True
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      id={`item-${index}-false`}
                      name={`item-${index}-answer`}
                      checked={item.correctAnswer === false}
                      onChange={() => updateItem(index, 'correctAnswer', false)}
                      className="w-4 h-4"
                    />
                    <Label htmlFor={`item-${index}-false`} className="font-normal cursor-pointer">
                      False
                    </Label>
                  </div>
                </div>
              </div>

              {/* Media */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FileUpload
                  label="Image (optional)"
                  value={item.image || ''}
                  onChange={(val) => updateItem(index, 'image', val)}
                  accept="image/*"
                  id={`item-${index}-image`}
                />

                <FileUpload
                  label="Audio (optional)"
                  value={item.audio || ''}
                  onChange={(val) => updateItem(index, 'audio', val)}
                  accept="audio/*"
                  id={`item-${index}-audio`}
                />
              </div>
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <p className="text-center text-muted-foreground py-8">No statements added yet. Click "Add Statement" to start.</p>
        )}

        {/* Summary */}
        {items.length > 0 && (
          <div className="border-t pt-4 bg-blue-50 p-4 rounded">
            <div className="text-sm font-medium mb-2">Summary</div>
            <div className="text-xs text-gray-600 space-y-1">
              <div>Total Statements: {items.length}</div>
              <div>True Answers: {items.filter((i: any) => i.correctAnswer === true).length}</div>
              <div>False Answers: {items.filter((i: any) => i.correctAnswer === false).length}</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
