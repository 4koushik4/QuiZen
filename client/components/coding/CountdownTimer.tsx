import { useEffect, useState } from "react";
import { formatRemainingTime, getRemainingTime } from "@/lib/coding-utils";
import { Card } from "@/components/ui/card";
import { AlertCircle, Clock } from "lucide-react";

interface CountdownTimerProps {
  endTime: string | Date;
  onTimeEnd?: () => void;
  onWarning?: () => void;
  warningMinutes?: number;
}

export function CountdownTimer({
  endTime,
  onTimeEnd,
  onWarning,
  warningMinutes = 5,
}: CountdownTimerProps) {
  const [remaining, setRemaining] = useState<number>(0);
  const [isExpired, setIsExpired] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      const { remaining: newRemaining, isExpired: expired } =
        getRemainingTime(endTime);

      setRemaining(newRemaining);

      if (expired && !isExpired) {
        setIsExpired(true);
        onTimeEnd?.();
        clearInterval(timer);
      }

      // Show warning
      const warningThreshold = warningMinutes * 60 * 1000;
      if (
        newRemaining <= warningThreshold &&
        newRemaining > 0 &&
        !showWarning
      ) {
        setShowWarning(true);
        onWarning?.();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime, onTimeEnd, onWarning, warningMinutes, isExpired, showWarning]);

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining / 1000) % 60);

  const getColor = () => {
    if (isExpired) return "text-red-600";
    if (minutes < warningMinutes) return "text-orange-600";
    return "text-green-600";
  };

  const getBgColor = () => {
    if (isExpired) return "bg-red-50 border-red-200";
    if (minutes < warningMinutes) return "bg-orange-50 border-orange-200";
    return "bg-blue-50 border-blue-200";
  };

  return (
    <Card className={`p-4 border-2 ${getBgColor()} sticky top-4 z-10`}>
      <div className="flex items-center gap-3">
        {isExpired ? (
          <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0" />
        ) : (
          <Clock className={`h-6 w-6 ${getColor()} flex-shrink-0`} />
        )}
        <div>
          <p className="text-xs font-semibold text-muted-foreground">
            Time Remaining
          </p>
          <p className={`text-3xl font-bold tabular-nums ${getColor()}`}>
            {isExpired
              ? "00:00"
              : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`}
          </p>
        </div>
      </div>
      {isExpired && (
        <p className="text-xs text-red-600 mt-2 font-semibold">
          Time's up! Your submission will be auto-submitted.
        </p>
      )}
      {showWarning && !isExpired && (
        <p className="text-xs text-orange-600 mt-2 font-semibold">
          ⚠️ Less than {warningMinutes} minutes remaining
        </p>
      )}
    </Card>
  );
}
