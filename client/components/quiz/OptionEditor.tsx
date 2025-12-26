import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, CheckCircle2, Circle } from "lucide-react";

interface OptionEditorProps {
  text: string;
  isSelected: boolean;
  onToggle: () => void;
  onTextChange: (value: string) => void;
  onRemove: () => void;
}

export function OptionEditor({
  text,
  isSelected,
  onToggle,
  onTextChange,
  onRemove,
interface OptionEditorProps {
  text: string;
  isSelected: boolean;
  onTextChange: (value: string) => void;
  onToggle: () => void;
  onRemove: () => void;
}

export function OptionEditor({ text, isSelected, onTextChange, onToggle, onRemove }: OptionEditorProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        variant={isSelected ? "default" : "outline"}
        size="icon"
        className="h-10 w-10 shrink-0"
        onClick={onToggle}
      >
        {isSelected ? "✓" : ""}
      </Button>
      <Input
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="Option text..."
        className="flex-1"
      />
      <Button variant="ghost" size="icon" onClick={onRemove} className="text-destructive">
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
