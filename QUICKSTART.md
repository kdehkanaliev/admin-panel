# Quick Start Guide

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to `http://localhost:5173`

## First Login

You'll need to use credentials from your backend API. The admin panel expects:
- Email: Your admin user's email
- Password: Your admin user's password

Make sure your backend is running on `http://localhost:6982` before attempting to login.

## Features Overview

### Dashboard
- Overview of user and game management capabilities
- Quick navigation to main features

### Users Management
- **View Users**: See all registered users with their stats
- **Create User**: Click "Add User" to create a new account
- **Edit User**: Click the edit icon to modify user details
- **User Details**: View level, total score, age, and admin status

### Games Management
- **Filter Games**: Use filters for type, level (1-10), and difficulty (easy/medium/hard)
- **Create Game**: Click "Add Game" to create a new game
  - Select game type (8 types available)
  - Set level (1-10) and difficulty
  - Define content and correct answer as JSON
  - Set points awarded
- **Edit Game**: Click the edit icon to modify game details
- **Delete Game**: Click the delete icon to remove a game

## Game Types

1. **Match Card** - Match words with images or words
2. **Odd One Out** - Identify the different item
3. **Write the Letter** - Draw letter correctly
4. **Word Builder** - Form words from letters
5. **Shadow Match** - Match objects with shadows
6. **Color Match** - Match colors
7. **Sort It** - Categorize cards
8. **Group & Match** - Select items in a category

## JSON Structure Examples

### Example Game Content (Match Card)
```json
{
  "question": "Match the animal with its name",
  "items": [
    { "image": "/images/cat.png", "text": "Cat" },
    { "image": "/images/dog.png", "text": "Dog" }
  ]
}
```

### Example Correct Answer
```json
{
  "matches": [
    { "item": 0, "pair": 0 },
    { "item": 1, "pair": 1 }
  ]
}
```

## Building for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

## Troubleshooting

### Backend Connection Issues
- Verify your backend is running on `http://localhost:6982`
- Check browser console for CORS errors
- Ensure your backend allows requests from `http://localhost:5173`

### Authentication Issues
- Clear browser localStorage and try logging in again
- Verify your credentials with the backend
- Check that the user account has admin privileges

### Build Issues
- Delete `node_modules` and run `npm install` again
- Clear the build cache: `rm -rf dist`
