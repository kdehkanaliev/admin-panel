import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Users,
  Gamepad2,
  BookOpen,
  LogOut,
  User,
  Type,
  ListTodo,
  Palette,
  Paintbrush,
  Layers,
  GripHorizontal,
  BarChart3,
} from "lucide-react";
import logo from "@/assets/logo.jpg";

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Users", href: "/users", icon: Users },
    { name: "Games", href: "/games/types", icon: Gamepad2 },
    { name: "Game Types", href: "/game-types", icon: Layers },
    { name: "Game Stats", href: "/game-types/stats", icon: BarChart3 },
    { name: "Courses", href: "/courses", icon: BookOpen },
    { name: "Letters", href: "/letters", icon: Type },
    { name: "Tasks", href: "/tasks", icon: ListTodo },
    { name: "Colors", href: "/colors", icon: Palette },
    { name: "Coloring Books", href: "/coloring-books", icon: Paintbrush },
    { name: "Scenes", href: "/scenes", icon: GripHorizontal },
    { name: "Avatars", href: "/avatars", icon: User },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="w-64 bg-card border-r">
          <div className="flex flex-col h-full">
            <Link
              to="/"
              className="block p-6 hover:opacity-90 transition-opacity"
            >
              <div className="flex items-center gap-3 mb-2">
                <img
                  src={logo}
                  alt="Koko logo"
                  className="h-12 w-auto rounded-lg"
                />
                <div>
                  <h1 className="text-xl font-bold text-foreground">
                    Koko
                  </h1>
                  <p className="text-xs text-muted-foreground">Admin Panel</p>
                </div>
              </div>
            </Link>

            <nav className="flex-1 px-4 space-y-1">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t">
              <div className="flex items-center gap-3 mb-3 px-3">
                <div className="flex-1">
                  <p className="text-sm font-medium">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
              </div>
              <Button variant="outline" className="w-full" onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto p-6">{children}</div>
        </div>
      </div>
    </div>
  );
};
