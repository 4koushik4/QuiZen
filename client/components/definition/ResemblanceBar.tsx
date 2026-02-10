import { useMemo } from "react";
import { Progress } from "@/components/ui/progress";

interface ResemblanceBarProps {
  similarity: number; // 0-100
  threshold?: number; // default 17
  showLabel?: boolean;
}

export function ResemblanceBar({
  similarity,
  threshold = 17,
  showLabel = true,
}: ResemblanceBarProps) {
  const meetsThreshold = similarity >= threshold;
  const color = meetsThreshold ? "bg-green-500" : "bg-yellow-500";
  const bgColor = meetsThreshold ? "bg-green-100" : "bg-yellow-100";

  return (
    <div className="space-y-2">
      {showLabel && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">
            Answer Resemblance
          </span>
          <div className="flex items-center gap-2">
            <span
              className={`text-lg font-bold ${meetsThreshold ? "text-green-600" : "text-yellow-600"}`}
            >
              {similarity}%
            </span>
            {meetsThreshold && (
              <span className="text-xs font-semibold text-green-600 px-2 py-1 bg-green-100 rounded">
                ✓ Awarded 0.5 marks
              </span>
            )}
            {!meetsThreshold && similarity > 0 && (
              <span className="text-xs font-semibold text-yellow-600 px-2 py-1 bg-yellow-100 rounded">
                Needs {threshold - similarity}% more
              </span>
            )}
          </div>
        </div>
      )}
      <div className={`rounded-full overflow-hidden ${bgColor} p-1`}>
        <Progress value={similarity} className="h-3" />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Low Match</span>
        <span className="font-semibold">
          {meetsThreshold ? "✓ Good Match" : "Threshold: " + threshold + "%"}
        </span>
        <span>Perfect Match</span>
      </div>
    </div>
  );
}
