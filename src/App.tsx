import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Layout } from '@/components/Layout';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';
import { Dashboard } from '@/pages/Dashboard';
import { Users } from '@/pages/Users';
import { Games } from '@/pages/Games';
import GameTypes from '@/pages/GameTypes';
import { CreateGame } from '@/pages/CreateGame';
import { EditGame } from '@/pages/EditGame';
import { Courses } from '@/pages/Courses';
import { CreateCourse } from '@/pages/CreateCourse';
import { EditCourse } from '@/pages/EditCourse';
import { Avatars } from '@/pages/Avatars';
import { Letters } from '@/pages/Letters';
import { CreateLetter } from '@/pages/CreateLetter';
import { EditLetter } from '@/pages/EditLetter';
import { Tasks } from '@/pages/Tasks';
import { CreateTask } from '@/pages/CreateTask';
import { EditTask } from '@/pages/EditTask';
import Colors from '@/pages/Colors';
import CreateColor from '@/pages/CreateColor';
import EditColor from '@/pages/EditColor';
import ColoringBooks from '@/pages/ColoringBooks';
import CreateColoringBook from '@/pages/CreateColoringBook';
import EditColoringBook from '@/pages/EditColoringBook';
import GameTypesList from '@/pages/GameTypesList';
import CreateGameType from '@/pages/CreateGameType';
import EditGameType from '@/pages/EditGameType';
import Scenes from '@/pages/Scenes';
import CreateScene from '@/pages/CreateScene';
import GameTypeDailyStats from '@/pages/GameTypeDailyStats';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

const AppRoutes: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <Register />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute>
            <Users />
          </ProtectedRoute>
        }
      />
      <Route
        path="/games/types"
        element={
          <ProtectedRoute>
            <GameTypes />
          </ProtectedRoute>
        }
      />
      <Route
        path="/games"
        element={
          <ProtectedRoute>
            <Games />
          </ProtectedRoute>
        }
      />
      <Route
        path="/games/create"
        element={
          <ProtectedRoute>
            <CreateGame />
          </ProtectedRoute>
        }
      />
      <Route
        path="/games/edit/:id"
        element={
          <ProtectedRoute>
            <EditGame />
          </ProtectedRoute>
        }
      />
      <Route
        path="/courses"
        element={
          <ProtectedRoute>
            <Courses />
          </ProtectedRoute>
        }
      />
      <Route
        path="/courses/create"
        element={
          <ProtectedRoute>
            <CreateCourse />
          </ProtectedRoute>
        }
      />
      <Route
        path="/courses/edit/:id"
        element={
          <ProtectedRoute>
            <EditCourse />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatars"
        element={
          <ProtectedRoute>
            <Avatars />
          </ProtectedRoute>
        }
      />
      <Route
        path="/letters"
        element={
          <ProtectedRoute>
            <Letters />
          </ProtectedRoute>
        }
      />
      <Route
        path="/letters/create"
        element={
          <ProtectedRoute>
            <CreateLetter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/letters/edit/:id"
        element={
          <ProtectedRoute>
            <EditLetter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks"
        element={
          <ProtectedRoute>
            <Tasks />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/create"
        element={
          <ProtectedRoute>
            <CreateTask />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/edit/:id"
        element={
          <ProtectedRoute>
            <EditTask />
          </ProtectedRoute>
        }
      />
      <Route
        path="/colors"
        element={
          <ProtectedRoute>
            <Colors />
          </ProtectedRoute>
        }
      />
      <Route
        path="/colors/create"
        element={
          <ProtectedRoute>
            <CreateColor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/colors/edit/:id"
        element={
          <ProtectedRoute>
            <EditColor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coloring-books"
        element={
          <ProtectedRoute>
            <ColoringBooks />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coloring-books/create"
        element={
          <ProtectedRoute>
            <CreateColoringBook />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coloring-books/edit/:id"
        element={
          <ProtectedRoute>
            <EditColoringBook />
          </ProtectedRoute>
        }
      />
      <Route
        path="/game-types"
        element={
          <ProtectedRoute>
            <GameTypesList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/game-types/create"
        element={
          <ProtectedRoute>
            <CreateGameType />
          </ProtectedRoute>
        }
      />
      <Route
        path="/game-types/edit/:id"
        element={
          <ProtectedRoute>
            <EditGameType />
          </ProtectedRoute>
        }
      />
      <Route
        path="/game-types/stats"
        element={
          <ProtectedRoute>
            <GameTypeDailyStats />
          </ProtectedRoute>
        }
      />
      <Route
        path="/scenes"
        element={
          <ProtectedRoute>
            <Scenes />
          </ProtectedRoute>
        }
      />
      <Route
        path="/scenes/create"
        element={
          <ProtectedRoute>
            <CreateScene />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
