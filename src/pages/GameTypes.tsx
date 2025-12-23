import { useNavigate } from "react-router-dom";
import { Card } from "../components/ui/card";
import {
  CircleDot,
  PenTool,
  Type,
  Lightbulb,
  Palette,
  ArrowDownUp,
  Grid3x3,
  Sparkles,
  Grid2x2,
  CheckCircle2
} from "lucide-react";

interface GameType {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const gameTypes: GameType[] = [
  // {
  //   id: "match_card",
  //   label: "Match Card",
  //   description: "Match cards with their pairs",
  //   icon: <Layers className="h-12 w-12" />,
  //   color: "bg-blue-500",
  // },
  {
    id: "odd_one_out",
    label: "Odd One Out",
    description: "Find the item that doesn't belong",
    icon: <CircleDot className="h-12 w-12" />,
    color: "bg-purple-500",
  },
  {
    id: "write_letter",
    label: "Write the Letter",
    description: "Practice writing letters",
    icon: <PenTool className="h-12 w-12" />,
    color: "bg-green-500",
  },
  {
    id: "word_builder",
    label: "Word Builder",
    description: "Build words from letters",
    icon: <Type className="h-12 w-12" />,
    color: "bg-yellow-500",
  },
  {
    id: "shadow_match",
    label: "Shadow Match",
    description: "Match objects with their shadows",
    icon: <Lightbulb className="h-12 w-12" />,
    color: "bg-indigo-500",
  },
  {
    id: "color_match",
    label: "Color Match",
    description: "Match items by color",
    icon: <Palette className="h-12 w-12" />,
    color: "bg-pink-500",
  },
  {
    id: "sort_it",
    label: "Sort It",
    description: "Sort items into categories",
    icon: <ArrowDownUp className="h-12 w-12" />,
    color: "bg-orange-500",
  },
  {
    id: "look_and_find",
    label: "Look & find",
    description: "Group related items together",
    icon: <Grid3x3 className="h-12 w-12" />,
    color: "bg-teal-500",
  },
  {
    id: "matching_pairs",
    label: "Matching Pairs",
    description: "Memory game - find matching pairs",
    icon: <Sparkles className="h-12 w-12" />,
    color: "bg-rose-500",
  },
  {
    id: "squares",
    label: "Vocabulary Squares",
    description: "Find hidden words in the grid",
    icon: <Grid2x2 className="h-12 w-12" />,
    color: "bg-cyan-500",
  },
  {
    id: "true_false",
    label: "True or False",
    description: "Decide if statements are true or false",
    icon: <CheckCircle2 className="h-12 w-12" />,
    color: "bg-emerald-500",
  },
];

export default function GameTypes() {
  const navigate = useNavigate();

  const handleGameTypeClick = (typeId: string) => {
    navigate(`/games?type=${typeId}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Game Types</h1>
        <p className="text-gray-500 mt-2">
          Select a game type to view all games of that type
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {gameTypes.map((gameType) => (
          <Card
            key={gameType.id}
            className="cursor-pointer hover:shadow-lg transition-shadow p-6"
            onClick={() => handleGameTypeClick(gameType.id)}
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className={`${gameType.color} text-white p-4 rounded-full`}>
                {gameType.icon}
              </div>
              <div>
                <h3 className="text-xl font-semibold">{gameType.label}</h3>
                <p className="text-gray-500 text-sm mt-1">
                  {gameType.description}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
