# Ibrat Kids Admin Panel

A modern admin panel for managing the Ibrat Kids educational platform. Built with React, TypeScript, Tailwind CSS, and shadcn/ui.

## Features

- **User Management**: Create, view, and update user accounts
- **Game Management**: Manage all 8 game types with complete CRUD operations
  - Match Card
  - Odd One Out
  - Write the Letter
  - Word Builder
  - Shadow Match
  - Color Match
  - Sort It
  - Group & Match
- **Authentication**: Secure login system with JWT
- **Responsive Design**: Mobile-friendly interface
- **Modern UI**: Built with shadcn/ui components and Tailwind CSS

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Backend API running on `http://localhost:6982`

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

The admin panel will be available at `http://localhost:5173`

## Project Structure

```
src/
├── components/
│   ├── ui/              # shadcn/ui components
│   └── Layout.tsx       # Main layout with sidebar
├── contexts/
│   └── AuthContext.tsx  # Authentication context
├── lib/
│   ├── api.ts          # API client and types
│   └── utils.ts        # Utility functions
├── pages/
│   ├── Dashboard.tsx   # Dashboard page
│   ├── Games.tsx       # Game management
│   ├── Login.tsx       # Login page
│   └── Users.tsx       # User management
├── App.tsx             # Main app with routing
└── main.tsx            # Entry point
```

## API Configuration

The admin panel connects to the backend API at `http://localhost:6982/api`. To change this, update the `API_BASE_URL` in `src/lib/api.ts`.

## Usage

### Login

1. Navigate to `http://localhost:5173`
2. Enter your admin credentials (email and password)
3. Click "Sign In"

### Managing Users

- View all users in the Users page
- Create new users with the "Add User" button
- Edit user information by clicking the edit icon
- View user statistics including level, total score, and admin status

### Managing Games

- Filter games by type, level, and difficulty
- Create new games with the "Add Game" button
- Edit existing games by clicking the edit icon
- Delete games with the delete icon
- Content and correct answers are stored as JSON objects

## Game Types

The admin panel supports all 8 game types:

1. **Match Card**: Match words with corresponding images or words
2. **Odd One Out**: Identify the different item from a group
3. **Write the Letter**: User draws letter correctly
4. **Word Builder**: Drag and drop letters to form correct word
5. **Shadow Match**: Match objects with their shadows
6. **Color Match**: Match colors correctly
7. **Sort It**: Categorize cards into correct categories
8. **Group & Match**: Identify and select items that belong to a category

## Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Development

- Run linter: `npm run lint`
- Preview production build: `npm run preview`

## Technologies Used

- **React 19** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **React Router** - Routing
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **Lucide React** - Icons

## License

ISC
