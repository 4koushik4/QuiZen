import { PowerUpConfig, PowerUpType } from "@shared/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Zap, Copy, Hourglass, RotateCcw, Shield, Flame, Eye } from "lucide-react";

const POWER_UPS: Record<PowerUpType, { name: string; icon: React.ReactNode; description: string; color: string }> = {
  "2x": {
    name: "2x Multiplier",
    icon: <Copy className="h-5 w-5" />,
    description: "Doubles the points earned for a correct answer. Perfect for boosting scores on tough questions!",
    color: "bg-blue-500/10 border-blue-200 dark:border-blue-800",
  },
  "50:50": {
    name: "50:50",
    icon: <Eye className="h-5 w-5" />,
    description: "Remove 2 wrong options from MCQ questions. Increases confidence when you're unsure!",
    color: "bg-purple-500/10 border-purple-200 dark:border-purple-800",
  },
  time_freeze: {
    name: "Time Freeze",
    icon: <Hourglass className="h-5 w-5" />,
    description: "Pause the timer for 5 seconds. Extra time to think through difficult questions.",
    color: "bg-cyan-500/10 border-cyan-200 dark:border-cyan-800",
  },
  second_chance: {
    name: "Second Chance",
    icon: <RotateCcw className="h-5 w-5" />,
    description: "Retry a question you answered wrong. Learn from mistakes instantly!",
    color: "bg-green-500/10 border-green-200 dark:border-green-800",
  },
  accuracy_shield: {
    name: "Accuracy Shield",
    icon: <Shield className="h-5 w-5" />,
    description: "Protect yourself from negative marking. No points lost for a wrong answer this time.",
    color: "bg-orange-500/10 border-orange-200 dark:border-orange-800",
  },
  streak_multiplier: {
    name: "Streak Multiplier",
    icon: <Flame className="h-5 w-5" />,
    description: "Build a streak of 5 correct answers to earn bonus points. Hot streak = bigger rewards!",
    color: "bg-red-500/10 border-red-200 dark:border-red-800",
  },
};

interface PowerUpSelectorProps {
  selectedPowerUps: PowerUpConfig[];
  onChange: (powerUps: PowerUpConfig[]) => void;
}

export function PowerUpSelector({ selectedPowerUps, onChange }: PowerUpSelectorProps) {
  const togglePowerUp = (type: PowerUpType) => {
    const existing = selectedPowerUps.find(p => p.type === type);
    if (existing) {
      onChange(selectedPowerUps.filter(p => p.type !== type));
    } else {
      const config = POWER_UPS[type];
      onChange([
        ...selectedPowerUps,
        {
          type,
          enabled: true,
          maxUses: undefined,
          description: config.description,
        }
      ]);
    }
  };

  const isSelected = (type: PowerUpType) => selectedPowerUps.some(p => p.type === type);

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-yellow-500 fill-yellow-500" />
          <div>
            <CardTitle>Power-ups</CardTitle>
            <CardDescription>
              Select which special features you want to include in your quiz. Students can use these to enhance their performance!
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground mb-4">
          Selected: {selectedPowerUps.length} / {Object.keys(POWER_UPS).length}
        </div>

        <div className="grid gap-3">
          {Object.entries(POWER_UPS).map(([type, config]) => {
            const selected = isSelected(type as PowerUpType);
            return (
              <button
                key={type}
                onClick={() => togglePowerUp(type as PowerUpType)}
                className={`text-left transition-all rounded-lg border-2 p-4 ${
                  selected
                    ? config.color + " border-opacity-100"
                    : "border-muted bg-muted/30 hover:bg-muted/50"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${selected ? "bg-white/50 dark:bg-black/30" : "bg-muted"}`}>
                    {config.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{config.name}</h3>
                      {selected && (
                        <Badge variant="secondary" className="text-xs">
                          Enabled
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{config.description}</p>
                  </div>
                  <div className="flex-shrink-0">
                    <div className={`h-6 w-6 rounded-full border-2 flex items-center justify-center ${
                      selected
                        ? "bg-primary border-primary"
                        : "border-muted-foreground/30"
                    }`}>
                      {selected && <div className="h-2 w-2 bg-primary-foreground rounded-full" />}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 p-4 rounded-lg bg-blue-500/10 border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-sm mb-2">💡 Creator Tips:</h4>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Start with 2-3 power-ups to keep the quiz balanced</li>
            <li>• Use <strong>50:50</strong> and <strong>Time Freeze</strong> for tough quizzes</li>
            <li>• <strong>Accuracy Shield</strong> works great for learning environments</li>
            <li>• <strong>Streak Multiplier</strong> encourages consistent performance</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
