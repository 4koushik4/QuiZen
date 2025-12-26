import { useState, useCallback } from "react";
import { PowerUpConfig, PowerUpType } from "@shared/api";

interface PowerUpState {
  used: Record<PowerUpType, number>; // How many times each power-up has been used
  active: PowerUpType | null; // Currently active power-up
  streakCount: number; // Current correct answer streak
  maxStreak: number; // Streak needed for multiplier (5)
}

interface PowerUpUsage {
  powerUp: PowerUpType;
  usedCount: number;
  isAvailable: boolean;
}

export function usePowerUps(availablePowerUps: PowerUpConfig[]) {
  const [state, setState] = useState<PowerUpState>({
    used: {
      "2x": 0,
      "50:50": 0,
      time_freeze: 0,
      second_chance: 0,
      accuracy_shield: 0,
      streak_multiplier: 0,
    },
    active: null,
    streakCount: 0,
    maxStreak: 5,
  });

  const usePowerUp = useCallback((type: PowerUpType) => {
    setState(prev => ({
      ...prev,
      used: {
        ...prev.used,
        [type]: prev.used[type] + 1,
      },
      active: type,
    }));
  }, []);

  const deactivatePowerUp = useCallback(() => {
    setState(prev => ({
      ...prev,
      active: null,
    }));
  }, []);

  const incrementStreak = useCallback(() => {
    setState(prev => ({
      ...prev,
      streakCount: prev.streakCount + 1,
    }));
  }, []);

  const resetStreak = useCallback(() => {
    setState(prev => ({
      ...prev,
      streakCount: 0,
    }));
  }, []);

  const getStreakBonus = useCallback((): number => {
    if (state.streakCount >= state.maxStreak) {
      return 1.5; // 50% bonus for 5+ streak
    }
    return 1; // No bonus
  }, [state.streakCount, state.maxStreak]);

  const canUse = (type: PowerUpType): boolean => {
    const config = availablePowerUps.find(p => p.type === type);
    if (!config || !config.enabled) return false;
    
    // Check if max uses exceeded
    if (config.maxUses !== undefined && config.maxUses !== null) {
      return state.used[type] < config.maxUses;
    }
    return true;
  };

  const getPowerUpUsages = (): PowerUpUsage[] => {
    return availablePowerUps
      .filter(p => p.enabled)
      .map(p => ({
        powerUp: p.type,
        usedCount: state.used[p.type],
        isAvailable: canUse(p.type),
      }));
  };

  const getStreakLevel = (): string => {
    if (state.streakCount === 0) return "None";
    if (state.streakCount < 3) return "Building";
    if (state.streakCount < 5) return `${state.streakCount}/5`;
    return "🔥 Hot!";
  };

  return {
    state,
    usePowerUp,
    deactivatePowerUp,
    incrementStreak,
    resetStreak,
    getStreakBonus,
    canUse,
    getPowerUpUsages,
    getStreakLevel,
  };
}
