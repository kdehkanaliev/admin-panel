const PRODUCTION_API_BASE_URL =
  "https://enthusiastic-vibrancy-production-5bac.up.railway.app/api";
const LOCAL_API_BASE_URL = "http://127.0.0.1:3000/api";
const isLocalHost =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (isLocalHost ? LOCAL_API_BASE_URL : PRODUCTION_API_BASE_URL)
).replace(/\/$/, "");
const API_ROOT_URL = API_BASE_URL.replace(/\/api\/?$/, "");

export { API_BASE_URL };

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

class ApiError extends Error {
  code: string;
  details?: any;

  constructor(code: string, message: string, details?: any) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = details;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data: ApiResponse<T> = await response.json();

  if (!data.success || !response.ok) {
    throw new ApiError(
      data.error?.code || "UNKNOWN_ERROR",
      data.error?.message || "An unknown error occurred",
      data.error?.details,
    );
  }

  return data.data as T;
}

function getAuthHeader(): HeadersInit {
  const token = localStorage.getItem("auth_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// User Types
export interface User {
  _id: string;
  name: string;
  email: string;
  age: number;
  totalScore: number;
  level?: number;
  isAdmin: boolean;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// Game Types
export interface Game {
  _id: string;
  name: string;
  type:
    | "match_card"
    | "odd_one_out"
    | "write_letter"
    | "word_builder"
    | "shadow_match"
    | "color_match"
    | "sort_it"
    | "look_and_find"
    | "matching_pairs"
    | "squares"
    | "chain_word"
    | "audio_choice"
    | "car_game"
    | "true_false"
    | "image_select"
    | "rolling_select";
  level?: number;
  difficulty: "easy" | "medium" | "hard";
  content: any;
  correctAnswer: any;
  points: number;
  timeLimit?: number;
  feedback?: any;
  isActive?: boolean;
  random?: boolean;
}

// Progress Types
export interface Progress {
  _id: string;
  userId: string;
  gameId: string;
  score: number;
  timeSpent: number;
  userAnswer: any;
  isCorrect: boolean;
  createdAt: string;
}

export interface UserStats {
  totalGamesPlayed: number;
  totalScore: number;
  averageScore: number;
  gamesCompleted: number;
  gamesByType: Record<string, number>;
  averageTimePerGame: number;
  currentLevel?: number;
}

// Course Types
export interface CourseVideo {
  _id?: string;
  id?: string;
  title: string;
  description: string;
  video_url: string;
  tests: CourseTest[];
  words?: Array<string | { text: string; image?: string; audio?: string }>;
}

export interface MatchingPair {
  image_url: string;
  text: string;
}

export interface MultipleChoiceTest {
  type: "multiple_choice";
  question: string;
  options: string[];
  correct_answer: string;
  points: number;
}

export interface MatchingTest {
  type: "matching";
  question: string;
  pairs: MatchingPair[];
  points: number;
}

export type CourseTest = MultipleChoiceTest | MatchingTest;

export interface Course {
  _id: string;
  title: string;
  description: string;
  level: number;
  difficulty: "easy" | "medium" | "hard";
  order: number;
  path: number;
  thumbnail: string;
  duration: number;
  introduction_video: string;
  introduction_text: string;
  course_videos: CourseVideo[];
  games?: string[];
  isActive: boolean;
  isLocked?: boolean;
  createdAt: string;
  updatedAt: string;
  title_text_image: string;
  background_image?: string;
  tasks?: string[];
}

// Avatar Types
export interface Avatar {
  _id: string;
  name: string;
  imageUrl: string;
  isActive: boolean;
  pre_defined: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// Letter Types
export interface LetterWord {
  word: string;
  image: string;
  audio: string;
}

export interface Letter {
  _id: string;
  letter: string;
  letter_sound: string;
  letter_video: string;
  words: LetterWord[];
  games?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Task Types
export interface TaskWord {
  word: string;
  audio: string;
  order: number;
}

export interface TaskGap {
  order: number;
  audio: string;
  options: string[];
  correctAnswerIndex: number;
}

export interface Task {
  _id: string;
  type: "assemble_sentence" | "fill_in_gaps";
  title: string;
  description: string;
  level: number;
  difficulty: "easy" | "medium" | "hard";

  // Fields for assemble_sentence type
  resultSentence?: string;
  finalSentenceAudio?: string;
  words?: TaskWord[];
  correctSequence?: number[];

  // Fields for fill_in_gaps type
  sentence?: string;
  sentenceAudio?: string;
  gaps?: TaskGap[];

  // Common optional fields
  video?: string;
  audio?: string;
  points?: number;
  timeLimit?: number;
  relatedLetters?: string[];
  relatedCourse?: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// Color Types
export interface Color {
  _id: string;
  name: string;
  hexCode: string;
  audio?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Coloring Book Types
export interface ColoringBook {
  _id: string;
  name: string;
  svgImage: string;
  finalResultAudio?: string;
  theme:
    | "animals"
    | "nature"
    | "objects"
    | "vehicles"
    | "food"
    | "people"
    | "buildings"
    | "toys"
    | "other";
  thumbnail?: string;
  isActive: boolean;
  order?: number;
  createdAt: string;
  updatedAt: string;
}

// Game Type Types
export interface GameType {
  id?: string;
  _id: string;
  name: string;
  identifier: string;
  coverImage: string;
  audio?: string;
  description?: string;
  isActive: boolean;
  isDynamic?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

const DYNAMIC_GAME_TYPES: GameType[] = [
  {
    id: "chain_word",
    _id: "chain_word",
    name: "Chain Word Game",
    identifier: "chain_word",
    coverImage: "",
    audio: "",
    description: "AI-powered English word chain game",
    isActive: true,
    isDynamic: true,
  },
  {
    id: "audio_choice",
    _id: "audio_choice",
    name: "Audio Choice Rocket",
    identifier: "audio_choice",
    coverImage: "",
    audio: "",
    description: "Audio-based rocket lane selection game",
    isActive: true,
    isDynamic: true,
  },
  {
    id: "car_game",
    _id: "car_game",
    name: "Car Game",
    identifier: "car_game",
    coverImage: "",
    audio: "",
    description: "Car game using greetings and food words",
    isActive: true,
    isDynamic: true,
  },
];

const getDynamicGameTypeFallback = (id: string) =>
  DYNAMIC_GAME_TYPES.find(
    (gameType) => gameType.id === id || gameType.identifier === id,
  );

const normalizeGameType = (gameType: GameType): GameType => ({
  ...gameType,
  _id: gameType._id || gameType.id || gameType.identifier,
});

// Scene Types
export interface SceneObject {
  _id: string;
  name: string;
  statement: string;
  image_url: string;
}

export interface SceneDropZone {
  object_id: string;
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}

export interface Scene {
  _id: string;
  image_url: string;
  objects: SceneObject[];
  drop_zones: SceneDropZone[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// API Client
export const api = {
  // Auth
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await fetch(`${API_BASE_URL}/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<LoginResponse>(response);
  },

  register: async (
    name: string,
    email: string,
    password: string,
    age: number,
  ): Promise<LoginResponse> => {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, age }),
    });
    return handleResponse<LoginResponse>(response);
  },

  // Users
  users: {
    getAll: async (): Promise<User[]> => {
      const response = await fetch(`${API_BASE_URL}/users`, {
        headers: getAuthHeader(),
      });
      const users = await handleResponse<User[]>(response);
      // Normalize id to _id if backend returns id instead of _id
      return users.map((user) => ({
        ...user,
        _id: user._id || (user as any).id,
      }));
    },

    getById: async (id: string): Promise<User> => {
      const response = await fetch(`${API_BASE_URL}/users/${id}`, {
        headers: getAuthHeader(),
      });
      const user = await handleResponse<User>(response);
      // Normalize id to _id if backend returns id instead of _id
      return {
        ...user,
        _id: user._id || (user as any).id,
      };
    },

    create: async (
      userData: Partial<User> & { password: string },
    ): Promise<LoginResponse> => {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(userData),
      });
      return handleResponse<LoginResponse>(response);
    },

    update: async (id: string, userData: Partial<User>): Promise<User> => {
      const response = await fetch(`${API_BASE_URL}/users/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(userData),
      });
      return handleResponse<User>(response);
    },

    getCurrentUser: async (): Promise<User> => {
      const response = await fetch(`${API_BASE_URL}/users/me`, {
        headers: getAuthHeader(),
      });
      return handleResponse<User>(response);
    },
  },

  // Games
  games: {
    getAll: async (params?: {
      type?: string;
      level?: number;
      difficulty?: string;
    }): Promise<Game[]> => {
      const queryParams = new URLSearchParams();
      if (params?.type) queryParams.append("type", params.type);
      if (params?.level) queryParams.append("level", params.level.toString());
      if (params?.difficulty)
        queryParams.append("difficulty", params.difficulty);

      const response = await fetch(`${API_BASE_URL}/games?${queryParams}`, {
        headers: getAuthHeader(),
      });
      const games = await handleResponse<Game[]>(response);
      // Normalize id to _id if backend returns id instead of _id
      return games.map((game) => ({
        ...game,
        _id: game._id || (game as any).id,
      }));
    },

    getById: async (id: string): Promise<Game> => {
      const response = await fetch(`${API_BASE_URL}/games/${id}`, {
        headers: getAuthHeader(),
      });
      const game = await handleResponse<Game>(response);
      // Normalize id to _id if backend returns id instead of _id
      return {
        ...game,
        _id: game._id || (game as any).id,
      };
    },

    create: async (gameData: Omit<Game, "_id">): Promise<Game> => {
      console.log("gameData: ", JSON.stringify(gameData));
      const response = await fetch(`${API_BASE_URL}/games`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(gameData),
      });
      return handleResponse<Game>(response);
    },

    update: async (id: string, gameData: Partial<Game>): Promise<Game> => {
      const response = await fetch(`${API_BASE_URL}/games/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(gameData),
      });
      return handleResponse<Game>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/games/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },

    getRandom: async (params?: {
      type?: string;
      level?: number;
    }): Promise<Game> => {
      const queryParams = new URLSearchParams();
      if (params?.type) queryParams.append("type", params.type);
      if (params?.level) queryParams.append("level", params.level.toString());

      const response = await fetch(
        `${API_BASE_URL}/games/random?${queryParams}`,
        {
          headers: getAuthHeader(),
        },
      );
      return handleResponse<Game>(response);
    },
  },

  // Progress
  progress: {
    submit: async (
      progressData: Omit<Progress, "_id" | "createdAt">,
    ): Promise<Progress> => {
      const response = await fetch(`${API_BASE_URL}/progress`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(progressData),
      });
      return handleResponse<Progress>(response);
    },

    getUserProgress: async (
      userId: string,
      params?: { limit?: number; gameType?: string },
    ): Promise<Progress[]> => {
      const queryParams = new URLSearchParams();
      if (params?.limit) queryParams.append("limit", params.limit.toString());
      if (params?.gameType) queryParams.append("gameType", params.gameType);

      const response = await fetch(
        `${API_BASE_URL}/progress/user/${userId}?${queryParams}`,
        {
          headers: getAuthHeader(),
        },
      );
      return handleResponse<Progress[]>(response);
    },

    getUserStats: async (userId: string): Promise<UserStats> => {
      const response = await fetch(
        `${API_BASE_URL}/progress/user/${userId}/stats`,
        {
          headers: getAuthHeader(),
        },
      );
      return handleResponse<UserStats>(response);
    },
  },

  // Courses
  courses: {
    getAll: async (params?: {
      level?: number;
      difficulty?: string;
      path?: number;
    }): Promise<Course[]> => {
      const queryParams = new URLSearchParams();
      if (params?.level) queryParams.append("level", params.level.toString());
      if (params?.difficulty)
        queryParams.append("difficulty", params.difficulty);
      if (params?.path) queryParams.append("path", params.path.toString());

      const response = await fetch(`${API_BASE_URL}/courses?${queryParams}`, {
        headers: getAuthHeader(),
      });
      const courses = await handleResponse<Course[]>(response);
      // Normalize id to _id if backend returns id instead of _id
      return courses.map((course) => ({
        ...course,
        _id: course._id || (course as any).id,
      }));
    },

    getById: async (id: string): Promise<Course> => {
      const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
        headers: getAuthHeader(),
      });
      const course = await handleResponse<Course>(response);
      // Normalize id to _id if backend returns id instead of _id
      return {
        ...course,
        _id: course._id || (course as any).id,
      };
    },

    create: async (formData: FormData): Promise<Course> => {
      const response = await fetch(`${API_BASE_URL}/courses`, {
        method: "POST",
        headers: getAuthHeader(),
        body: formData,
      });
      return handleResponse<Course>(response);
    },

    update: async (id: string, formData: FormData): Promise<Course> => {
      const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
        method: "PUT",
        headers: getAuthHeader(),
        body: formData,
      });
      return handleResponse<Course>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },
  },

  // Avatars
  avatars: {
    getAll: async (): Promise<Avatar[]> => {
      const response = await fetch(`${API_BASE_URL}/avatars`, {
        headers: getAuthHeader(),
      });
      const avatars = await handleResponse<Avatar[]>(response);
      return avatars.map((avatar) => ({
        ...avatar,
        _id: avatar._id || (avatar as any).id,
      }));
    },

    getById: async (id: string): Promise<Avatar> => {
      const response = await fetch(`${API_BASE_URL}/avatars/${id}`, {
        headers: getAuthHeader(),
      });
      const avatar = await handleResponse<Avatar>(response);
      return {
        ...avatar,
        _id: avatar._id || (avatar as any).id,
      };
    },

    create: async (avatarData: {
      name: string;
      imageUrl: string;
      pre_defined?: boolean;
    }): Promise<Avatar> => {
      const response = await fetch(`${API_BASE_URL}/avatars`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(avatarData),
      });
      return handleResponse<Avatar>(response);
    },

    update: async (
      id: string,
      avatarData: { name?: string; imageUrl?: string },
    ): Promise<Avatar> => {
      const response = await fetch(`${API_BASE_URL}/avatars/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(avatarData),
      });
      return handleResponse<Avatar>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/avatars/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },
  },

  // Letters
  letters: {
    getAll: async (params?: { letter?: string }): Promise<Letter[]> => {
      const queryParams = new URLSearchParams();
      if (params?.letter) queryParams.append("letter", params.letter);

      const response = await fetch(`${API_BASE_URL}/letters?${queryParams}`, {
        headers: getAuthHeader(),
      });
      const letters = await handleResponse<Letter[]>(response);
      return letters.map((letter) => ({
        ...letter,
        _id: letter._id || (letter as any).id,
      }));
    },

    getById: async (id: string): Promise<Letter> => {
      const response = await fetch(`${API_BASE_URL}/letters/${id}`, {
        headers: getAuthHeader(),
      });
      const letter = await handleResponse<Letter>(response);
      return {
        ...letter,
        _id: letter._id || (letter as any).id,
      };
    },

    create: async (
      letterData: Omit<Letter, "_id" | "createdAt" | "updatedAt">,
    ): Promise<Letter> => {
      const response = await fetch(`${API_BASE_URL}/letters`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(letterData),
      });
      return handleResponse<Letter>(response);
    },

    update: async (
      id: string,
      letterData: Partial<Letter>,
    ): Promise<Letter> => {
      const response = await fetch(`${API_BASE_URL}/letters/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(letterData),
      });
      return handleResponse<Letter>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/letters/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },
  },

  // Tasks
  tasks: {
    getAll: async (params?: {
      type?: string;
      level?: number;
      difficulty?: string;
      shuffle?: boolean;
    }): Promise<Task[]> => {
      const queryParams = new URLSearchParams();
      if (params?.type) queryParams.append("type", params.type);
      if (params?.level) queryParams.append("level", params.level.toString());
      if (params?.difficulty)
        queryParams.append("difficulty", params.difficulty);
      if (params?.shuffle !== undefined)
        queryParams.append("shuffle", params.shuffle.toString());

      const response = await fetch(`${API_BASE_URL}/tasks?${queryParams}`, {
        headers: getAuthHeader(),
      });
      const tasks = await handleResponse<Task[]>(response);
      return tasks.map((task) => ({
        ...task,
        _id: task._id || (task as any).id,
      }));
    },

    getById: async (
      id: string,
      params?: { shuffle?: boolean },
    ): Promise<Task> => {
      const queryParams = new URLSearchParams();
      if (params?.shuffle !== undefined)
        queryParams.append("shuffle", params.shuffle.toString());

      const response = await fetch(
        `${API_BASE_URL}/tasks/${id}?${queryParams}`,
        {
          headers: getAuthHeader(),
        },
      );
      const task = await handleResponse<Task>(response);
      return {
        ...task,
        _id: task._id || (task as any).id,
      };
    },

    create: async (
      taskData: Omit<Task, "_id" | "createdAt" | "updatedAt" | "createdBy">,
    ): Promise<Task> => {
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(taskData),
      });
      return handleResponse<Task>(response);
    },

    update: async (id: string, taskData: Partial<Task>): Promise<Task> => {
      const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(taskData),
      });
      return handleResponse<Task>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },
  },

  // Colors
  colors: {
    getAll: async (): Promise<Color[]> => {
      const response = await fetch(`${API_BASE_URL}/colors`, {
        headers: getAuthHeader(),
      });
      const colors = await handleResponse<Color[]>(response);
      return colors.map((color) => ({
        ...color,
        _id: color._id || (color as any).id,
      }));
    },

    getById: async (id: string): Promise<Color> => {
      const response = await fetch(`${API_BASE_URL}/colors/${id}`, {
        headers: getAuthHeader(),
      });
      const color = await handleResponse<Color>(response);
      return {
        ...color,
        _id: color._id || (color as any).id,
      };
    },

    create: async (colorData: {
      name: string;
      hexCode: string;
      audio?: string;
    }): Promise<Color> => {
      const response = await fetch(`${API_BASE_URL}/colors`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(colorData),
      });
      return handleResponse<Color>(response);
    },

    update: async (id: string, colorData: Partial<Color>): Promise<Color> => {
      const response = await fetch(`${API_BASE_URL}/colors/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(colorData),
      });
      return handleResponse<Color>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/colors/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },
  },

  // Coloring Books
  coloringBooks: {
    getAll: async (params?: { theme?: string }): Promise<ColoringBook[]> => {
      const queryParams = new URLSearchParams();
      if (params?.theme) queryParams.append("theme", params.theme);

      const response = await fetch(
        `${API_BASE_URL}/coloring-books?${queryParams}`,
        {
          headers: getAuthHeader(),
        },
      );
      const coloringBooks = await handleResponse<ColoringBook[]>(response);
      return coloringBooks.map((book) => ({
        ...book,
        _id: book._id || (book as any).id,
      }));
    },

    getById: async (id: string): Promise<ColoringBook> => {
      const response = await fetch(`${API_BASE_URL}/coloring-books/${id}`, {
        headers: getAuthHeader(),
      });
      const coloringBook = await handleResponse<ColoringBook>(response);
      return {
        ...coloringBook,
        _id: coloringBook._id || (coloringBook as any).id,
      };
    },

    create: async (bookData: {
      name: string;
      svgImage: string;
      theme: string;
      finalResultAudio?: string;
      thumbnail?: string;
    }): Promise<ColoringBook> => {
      const response = await fetch(`${API_BASE_URL}/coloring-books`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(bookData),
      });
      return handleResponse<ColoringBook>(response);
    },

    update: async (
      id: string,
      bookData: Partial<ColoringBook>,
    ): Promise<ColoringBook> => {
      const response = await fetch(`${API_BASE_URL}/coloring-books/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(bookData),
      });
      return handleResponse<ColoringBook>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/coloring-books/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },

    reorder: async (
      ids: string[],
    ): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/coloring-books/reorder`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify({ ids }),
      });
      return handleResponse<void>(response);
    },
  },

  // Game Types
  gameTypes: {
    getAll: async (): Promise<GameType[]> => {
      const response = await fetch(`${API_BASE_URL}/game-types`, {
        headers: getAuthHeader(),
      });
      const gameTypes = await handleResponse<GameType[]>(response);
      const normalizedGameTypes = gameTypes.map(normalizeGameType);
      const existingIdentifiers = new Set(
        normalizedGameTypes.map((gameType) => gameType.identifier),
      );
      const missingDynamicGameTypes = DYNAMIC_GAME_TYPES.filter(
        (gameType) => !existingIdentifiers.has(gameType.identifier),
      );

      return [...normalizedGameTypes, ...missingDynamicGameTypes];
    },

    getById: async (id: string): Promise<GameType> => {
      const response = await fetch(`${API_BASE_URL}/game-types/${id}`, {
        headers: getAuthHeader(),
      });

      try {
        return normalizeGameType(await handleResponse<GameType>(response));
      } catch (error) {
        const fallback = getDynamicGameTypeFallback(id);

        if (fallback && error instanceof ApiError && error.code === "NOT_FOUND") {
          return fallback;
        }

        throw error;
      }
    },

    getGamesByType: async (
      id: string,
      params?: { difficulty?: string; level?: number },
    ): Promise<Game[]> => {
      const queryParams = new URLSearchParams();
      if (params?.difficulty)
        queryParams.append("difficulty", params.difficulty);
      if (params?.level) queryParams.append("level", params.level.toString());

      const response = await fetch(
        `${API_BASE_URL}/game-types/${id}/games?${queryParams}`,
        {
          headers: getAuthHeader(),
        },
      );
      const result = await handleResponse<any>(response);
      // The API returns { gameType, identifier, count, data }
      return result.data || result;
    },

    create: async (gameTypeData: {
      name: string;
      identifier: string;
      coverImage: string;
      description?: string;
    }): Promise<GameType> => {
      const response = await fetch(`${API_BASE_URL}/game-types`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(gameTypeData),
      });
      return handleResponse<GameType>(response);
    },

    update: async (
      id: string,
      gameTypeData: Partial<GameType>,
    ): Promise<GameType> => {
      const response = await fetch(`${API_BASE_URL}/game-types/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify(gameTypeData),
      });
      return handleResponse<GameType>(response);
    },

    updateCoverImage: async (
      id: string,
      coverImage?: File,
    ): Promise<GameType> => {
      const formData = new FormData();
      if (coverImage) formData.append("coverImage", coverImage);

      const response = await fetch(`${API_BASE_URL}/game-types/${id}/cover-image`, {
        method: "PUT",
        headers: getAuthHeader(),
        body: formData,
      });

      try {
        return normalizeGameType(await handleResponse<GameType>(response));
      } catch (error) {
        const fallback = getDynamicGameTypeFallback(id);

        if (
          fallback &&
          !coverImage &&
          error instanceof ApiError &&
          error.code === "NOT_FOUND"
        ) {
          return fallback;
        }

        throw error;
      }
    },

    updateCarGameAudio: async (
      audio?: File,
    ): Promise<GameType> => {
      const formData = new FormData();
      if (audio) formData.append("audio", audio);

      const response = await fetch(`${API_BASE_URL}/game-types/car_game/audio`, {
        method: "PUT",
        headers: getAuthHeader(),
        body: formData,
      });

      try {
        return normalizeGameType(await handleResponse<GameType>(response));
      } catch (error) {
        const fallback = getDynamicGameTypeFallback("car_game");

        if (
          fallback &&
          !audio &&
          error instanceof ApiError &&
          error.code === "NOT_FOUND"
        ) {
          return fallback;
        }

        throw error;
      }
    },

    uploadAudioChoiceWordImage: async (params: {
      courseId: string;
      videoId?: string;
      videoIndex?: number;
      word: string;
      image: File;
    }): Promise<{ courseId: string; videoId: string; word: any }> => {
      const formData = new FormData();
      formData.append("courseId", params.courseId);
      if (params.videoId) formData.append("videoId", params.videoId);
      if (params.videoIndex !== undefined) {
        formData.append("videoIndex", String(params.videoIndex));
      }
      formData.append("word", params.word);
      formData.append("image", params.image);

      const response = await fetch(`${API_ROOT_URL}/game/audio-choice/word-image`, {
        method: "PUT",
        headers: getAuthHeader(),
        body: formData,
      });
      return handleResponse<{ courseId: string; videoId: string; word: any }>(
        response,
      );
    },

    uploadAudioChoiceWordAudio: async (params: {
      courseId: string;
      videoId?: string;
      videoIndex?: number;
      word: string;
      audio: File;
    }): Promise<{ courseId: string; videoId: string; word: any }> => {
      const formData = new FormData();
      formData.append("courseId", params.courseId);
      if (params.videoId) formData.append("videoId", params.videoId);
      if (params.videoIndex !== undefined) {
        formData.append("videoIndex", String(params.videoIndex));
      }
      formData.append("word", params.word);
      formData.append("audio", params.audio);

      const response = await fetch(`${API_ROOT_URL}/game/audio-choice/word-audio`, {
        method: "PUT",
        headers: getAuthHeader(),
        body: formData,
      });
      return handleResponse<{ courseId: string; videoId: string; word: any }>(
        response,
      );
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/game-types/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },

    getStatistics: async (): Promise<
      Array<{ id: string; name: string; identifier: string; opens: number }>
    > => {
      const response = await fetch(`${API_BASE_URL}/game-types/statistics`, {
        headers: getAuthHeader(),
      });
      return handleResponse<
        Array<{ id: string; name: string; identifier: string; opens: number }>
      >(response);
    },

    getDailyStatistics: async (params?: {
      from?: string;
      to?: string;
      identifier?: string;
    }): Promise<
      Array<{ identifier: string; date: string; count: number }>
    > => {
      const queryParams = new URLSearchParams();
      if (params?.from) queryParams.append("from", params.from);
      if (params?.to) queryParams.append("to", params.to);
      if (params?.identifier) queryParams.append("identifier", params.identifier);

      const response = await fetch(
        `${API_BASE_URL}/game-types/statistics/daily?${queryParams}`,
        {
          headers: getAuthHeader(),
        },
      );
      return handleResponse<
        Array<{ identifier: string; date: string; count: number }>
      >(response);
    },
  },

  // Scenes
  scenes: {
    getAll: async (params?: {
      limit?: number;
      offset?: number;
    }): Promise<{ data: Scene[]; total: number }> => {
      const queryParams = new URLSearchParams();
      if (params?.limit) queryParams.append("limit", params.limit.toString());
      if (params?.offset)
        queryParams.append("offset", params.offset.toString());

      const response = await fetch(`${API_BASE_URL}/scenes?${queryParams}`, {
        headers: getAuthHeader(),
      });
      const result = await handleResponse<any>(response);
      const scenes = (result.data || result || []).map((scene: any) => ({
        ...scene,
        _id: scene._id || scene.id,
      }));
      return { data: scenes, total: result.total || scenes.length };
    },

    getById: async (id: string): Promise<Scene> => {
      const response = await fetch(
        `${API_BASE_URL}/scenes/${id}?skipStarDeduction=true`,
        {
          headers: getAuthHeader(),
        },
      );
      const scene = await handleResponse<Scene>(response);
      return {
        ...scene,
        _id: scene._id || (scene as any).id,
      };
    },

    create: async (formData: FormData): Promise<Scene> => {
      const response = await fetch(`${API_BASE_URL}/scenes`, {
        method: "POST",
        headers: getAuthHeader(),
        body: formData,
      });
      return handleResponse<Scene>(response);
    },

    delete: async (id: string): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/scenes/${id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      return handleResponse<void>(response);
    },
  },
};

export { ApiError };
