import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Language, LANGUAGE_NAMES } from "@/lib/coding-utils";

interface LanguageSelectorProps {
  value: Language;
  onChange: (language: Language) => void;
  allowedLanguages?: Language[];
  disabled?: boolean;
}

const LANGUAGE_ORDER: Language[] = ["python", "javascript", "java", "c", "cpp"];

export function LanguageSelector({
  value,
  onChange,
  allowedLanguages = LANGUAGE_ORDER,
  disabled = false,
}: LanguageSelectorProps) {
  const availableLanguages = LANGUAGE_ORDER.filter((lang) =>
    allowedLanguages.includes(lang),
  );

  return (
    <div className="space-y-2">
      <label className="text-sm font-semibold">Language</label>
      <Select
        value={value}
        onValueChange={(val) => onChange(val as Language)}
        disabled={disabled}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select a language" />
        </SelectTrigger>
        <SelectContent>
          {availableLanguages.map((lang) => (
            <SelectItem key={lang} value={lang}>
              {LANGUAGE_NAMES[lang]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">
        Select your preferred programming language
      </p>
    </div>
  );
}
