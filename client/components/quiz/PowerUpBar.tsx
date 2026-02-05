import { PowerUpConfig, PowerUpType } from "@shared/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, Eye, Hourglass, RotateCcw, Shield, Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

const POWER_UP_ICONS: Record<PowerUpType, React.ReactNode> = {
  "2x": <Copy className="h-4 w-4" />,
  "50:50": <Eye className="h-4 w-4" />,
  time_freeze: <Hourglass className="h-4 w-4" />,
  second_chance: <RotateCcw className="h-4 w-4" />,
  accuracy_shield: <Shield className="h-4 w-4" />,
  streak_multiplier: <Flame className="h-4 w-4" />,
};

const POWER_UP_COLORS: Record<PowerUpType, string> = {
  "2x": "bg-blue-500 hover:bg-blue-600",
  "50:50": "bg-purple-500 hover:bg-purple-600",
  time_freeze: "bg-cyan-500 hover:bg-cyan-600",
  second_chance: "bg-green-500 hover:bg-green-600",
  accuracy_shield: "bg-orange-500 hover:bg-orange-600",
  streak_multiplier: "bg-red-500 hover:bg-red-600",
};

const POWER_UP_NAMES: Record<PowerUpType, string> = {
  "2x": "2x Multiplier",
  "50:50": "50:50",
  time_freeze: "Time Freeze",
  second_chance: "Second Chance",
  accuracy_shield: "Accuracy Shield",
  streak_multiplier: "Streak Multiplier",
};

interface PowerUpBarProps {
  availablePowerUps: PowerUpConfig[];
  usedCount: Record<PowerUpType, number>;
  onPowerUpClick: (type: PowerUpType) => void;
  canUse: (type: PowerUpType) => boolean;
  streakCount: number;
  streakLevel: string;
}

export function PowerUpBar({
  availablePowerUps,
  usedCount,
  onPowerUpClick,
  canUse,
  streakCount,
  streakLevel,
}: PowerUpBarProps) {
  const enabledPowerUps = availablePowerUps.filter((p) => p.enabled);
  const [disposingPowerUps, setDisposingPowerUps] = useState<Set<PowerUpType>>(
    new Set(),
  );

  // Track which power-ups just got used and animate them out
  useEffect(() => {
    enabledPowerUps.forEach((powerUp) => {
      const maxUses = powerUp.maxUses ?? 1;
      const currentUses = usedCount[powerUp.type] || 0;

      // If max uses reached and not already marked for disposal, start disposal animation
      if (currentUses >= maxUses && !disposingPowerUps.has(powerUp.type)) {
        const newDisposing = new Set(disposingPowerUps);
        newDisposing.add(powerUp.type);
        setDisposingPowerUps(newDisposing);

        // Keep the animation visible for 600ms then remove
        setTimeout(() => {
          setDisposingPowerUps((prev) => {
            const updated = new Set(prev);
            updated.delete(powerUp.type);
            return updated;
          });
        }, 600);
      }
    });
  }, [usedCount, enabledPowerUps, disposingPowerUps]);

  if (enabledPowerUps.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3 mb-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Power-ups</h3>
        {streakCount > 0 && (
          <Badge
            variant="outline"
            className="bg-red-500/10 border-red-200 dark:border-red-800"
          >
            🔥 Streak: {streakLevel}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <AnimatePresence mode="popLayout">
          {enabledPowerUps.map((powerUp) => {
            const isAvailable = canUse(powerUp.type);
            const used = usedCount[powerUp.type];
            const isDisposing = disposingPowerUps.has(powerUp.type);

            return (
              <motion.div
                key={powerUp.type}
                layout
                initial={{ opacity: 1, scale: 1 }}
                animate={
                  isDisposing
                    ? { opacity: 0, scale: 0, rotate: 180 }
                    : { opacity: 1, scale: 1, rotate: 0 }
                }
                exit={{ opacity: 0, scale: 0 }}
                transition={{
                  duration: 0.6,
                  type: "spring",
                  stiffness: 200,
                  damping: 20,
                }}
              >
                <Button
                  onClick={() => onPowerUpClick(powerUp.type)}
                  disabled={!isAvailable || isDisposing}
                  className={cn(
                    "h-auto w-full flex flex-col items-center justify-center gap-1 py-2 px-2 relative text-white transition-all",
                    isDisposing && "pointer-events-none",
                    isAvailable && !isDisposing
                      ? POWER_UP_COLORS[powerUp.type]
                      : "bg-muted opacity-50 cursor-not-allowed",
                  )}
                  title={powerUp.description}
                >
                  <motion.div
                    className="text-lg"
                    animate={isDisposing ? { rotate: 360 } : { rotate: 0 }}
                    transition={{ duration: 0.6 }}
                  >
                    {POWER_UP_ICONS[powerUp.type]}
                  </motion.div>
                  <span className="text-xs font-semibold text-center leading-tight">
                    {POWER_UP_NAMES[powerUp.type].split(" ")[0]}
                  </span>
                  {used > 0 && (
                    <Badge className="absolute -top-2 -right-2 bg-destructive text-white text-xs h-5 w-5 flex items-center justify-center p-0">
                      {used}
                    </Badge>
                  )}
                </Button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <div className="text-xs text-muted-foreground space-y-1">
        <p className="font-semibold">How to use:</p>
        <ul className="list-disc list-inside space-y-0.5">
          <li>
            <strong>2x:</strong> Double your points if you answer correctly
          </li>
          <li>
            <strong>50:50:</strong> Remove 2 wrong options
          </li>
          <li>
            <strong>Time Freeze:</strong> Pause timer for 5 seconds
          </li>
          <li>
            <strong>Second Chance:</strong> Retry after a wrong answer
          </li>
          <li>
            <strong>Accuracy Shield:</strong> No negative marking
          </li>
          <li>
            <strong>Streak:</strong> 5 correct answers = 50% bonus points
          </li>
        </ul>
      </div>
    </div>
  );
}
