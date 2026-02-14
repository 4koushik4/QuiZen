import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, RotateCcw } from "lucide-react";

declare global {
  interface Window {
    ace: any;
    ACE_EDITOR?: any;
  }
}

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  language: "python" | "javascript" | "java" | "c" | "cpp";
  readOnly?: boolean;
  height?: string;
  theme?: "light" | "dark";
}

export function CodeEditor({
  code,
  onChange,
  language,
  readOnly = false,
  height = "400px",
  theme = "light",
}: CodeEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const aceEditorRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);

  const languageModeMap: Record<
    "python" | "javascript" | "java" | "c" | "cpp",
    string
  > = {
    python: "ace/mode/python",
    javascript: "ace/mode/javascript",
    java: "ace/mode/java",
    c: "ace/mode/c_cpp",
    cpp: "ace/mode/c_cpp",
  };

  // Load ACE editor dynamically
  useEffect(() => {
    const loadAce = async () => {
      if (!window.ace) {
        // Load from CDN
        const script = document.createElement("script");
        script.src =
          "https://cdnjs.cloudflare.com/ajax/libs/ace/1.32.2/ace.min.js";
        script.async = true;
        script.onload = () => {
          initEditor();
        };
        document.head.appendChild(script);

        // Load theme
        const themeScript = document.createElement("script");
        themeScript.src =
          "https://cdnjs.cloudflare.com/ajax/libs/ace/1.32.2/theme-monokai.min.js";
        document.head.appendChild(themeScript);
      } else {
        initEditor();
      }
    };

    const initEditor = () => {
      if (!editorRef.current || !window.ace) return;

      const editor = window.ace.edit(editorRef.current, {
        mode: languageModeMap[language],
        theme: theme === "dark" ? "ace/theme/monokai" : "ace/theme/clouds",
        fontSize: 14,
        fontFamily:
          '"Monaco", "Menlo", "Ubuntu Mono", "Courier New", monospace',
        showLineNumbers: true,
        showGutter: true,
        highlightActiveLine: true,
        behavioursEnabled: true,
        wrapBehavioursEnabled: true,
        enableBasicAutocompletion: true,
        enableLiveAutocompletion: true,
        readOnly: readOnly,
      });

      editor.session.setValue(code);

      editor.session.on("change", () => {
        onChange(editor.getValue());
      });

      aceEditorRef.current = editor;
      setLoading(false);
    };

    loadAce();
  }, []);

  // Update language mode when language changes
  useEffect(() => {
    if (aceEditorRef.current) {
      aceEditorRef.current.session.setMode(languageModeMap[language]);
    }
  }, [language]);

  // Update theme
  useEffect(() => {
    if (aceEditorRef.current) {
      const themeName =
        theme === "dark" ? "ace/theme/monokai" : "ace/theme/clouds";
      aceEditorRef.current.setTheme(themeName);
    }
  }, [theme]);

  const resetCode = () => {
    if (aceEditorRef.current) {
      aceEditorRef.current.session.setValue("");
      onChange("");
    }
  };

  const formatCode = () => {
    if (aceEditorRef.current) {
      aceEditorRef.current.execCommand("formatCode");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-semibold">Code Editor</h3>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={resetCode}
            disabled={readOnly}
            className="gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>
      </div>

      {loading && (
        <div
          className="flex items-center justify-center bg-muted rounded-md"
          style={{ height }}
        >
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )}

      <div
        ref={editorRef}
        style={{ height, display: loading ? "none" : "block" }}
        className="border rounded-md overflow-hidden bg-white dark:bg-gray-900 text-black dark:text-white"
      />
    </div>
  );
}
