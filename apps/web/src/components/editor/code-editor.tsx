'use client';

import { useRef, useState } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import { Play, Send, Lightbulb, ChevronDown } from 'lucide-react';
import { Language } from '@codearena/shared-types';
import { clsx } from 'clsx';

const LANGUAGE_OPTIONS: { value: Language; label: string; monacoLang: string }[] = [
  { value: Language.PYTHON, label: 'Python 3', monacoLang: 'python' },
  { value: Language.JAVASCRIPT, label: 'JavaScript', monacoLang: 'javascript' },
  { value: Language.JAVA, label: 'Java', monacoLang: 'java' },
  { value: Language.C, label: 'C', monacoLang: 'c' },
  { value: Language.CPP, label: 'C++', monacoLang: 'cpp' },
];

const DEFAULT_CODE: Record<Language, string> = {
  [Language.PYTHON]: `def solution():\n    # Write your solution here\n    pass\n`,
  [Language.JAVASCRIPT]: `function solution() {\n  // Write your solution here\n}\n`,
  [Language.JAVA]: `import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n`,
  [Language.C]: `#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
  [Language.CPP]: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
};

interface CodeEditorProps {
  problemId: string;
  contestId?: string;
  onSubmit: (language: Language, code: string, contestId?: string) => void;
  onRun?: (language: Language, code: string, input: string) => void;
  onHint?: (language: Language, code: string) => void;
  isSubmitting?: boolean;
  isRunning?: boolean;
}

export function CodeEditor({
  problemId,
  contestId,
  onSubmit,
  onRun,
  onHint,
  isSubmitting,
  isRunning,
}: CodeEditorProps) {
  const [language, setLanguage] = useState<Language>(Language.PYTHON);
  const [code, setCode] = useState(DEFAULT_CODE[Language.PYTHON]);
  const [customInput, setCustomInput] = useState('');
  const [showInput, setShowInput] = useState(false);
  const editorRef = useRef<any>(null);

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  const handleLanguageChange = (newLang: Language) => {
    setLanguage(newLang);
    setCode(DEFAULT_CODE[newLang]);
  };

  const langOption = LANGUAGE_OPTIONS.find((l) => l.value === language)!;

  return (
    <div className="flex flex-col h-full bg-dark-900">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-dark-800 border-b border-dark-600">
        {/* Language selector */}
        <div className="relative">
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as Language)}
            className="appearance-none bg-dark-700 text-dark-100 text-sm px-3 py-1.5 pr-8 rounded border border-dark-600 focus:outline-none focus:border-brand-500 cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-dark-400 pointer-events-none" />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {onHint && (
            <button
              onClick={() => onHint(language, code)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-yellow-400 border border-yellow-500/30 rounded hover:bg-yellow-500/10 transition-colors"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              AI Hint
            </button>
          )}

          {onRun && (
            <button
              onClick={() => onRun(language, code, customInput)}
              disabled={isRunning}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 text-sm text-green-400 border border-green-500/30 rounded hover:bg-green-500/10 transition-colors',
                isRunning && 'opacity-50 cursor-not-allowed',
              )}
            >
              <Play className="w-3.5 h-3.5" />
              {isRunning ? 'Running...' : 'Run'}
            </button>
          )}

          <button
            onClick={() => onSubmit(language, code, contestId)}
            disabled={isSubmitting}
            className={clsx(
              'flex items-center gap-1.5 px-4 py-1.5 text-sm bg-brand-600 text-white rounded hover:bg-brand-700 transition-colors',
              isSubmitting && 'opacity-50 cursor-not-allowed',
            )}
          >
            <Send className="w-3.5 h-3.5" />
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 min-h-0">
        <Editor
          height="100%"
          language={langOption.monacoLang}
          value={code}
          onChange={(val) => setCode(val || '')}
          onMount={handleMount}
          theme="vs-dark"
          options={{
            fontSize: 14,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            fontLigatures: true,
            minimap: { enabled: false },
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            insertSpaces: true,
            wordWrap: 'off',
            padding: { top: 12, bottom: 12 },
            scrollbar: {
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6,
            },
          }}
        />
      </div>

      {/* Custom input panel */}
      <div className="border-t border-dark-600">
        <button
          onClick={() => setShowInput(!showInput)}
          className="flex items-center gap-1 px-4 py-2 text-xs text-dark-400 hover:text-dark-200 w-full text-left"
        >
          <ChevronDown className={clsx('w-3 h-3 transition-transform', showInput && 'rotate-180')} />
          Custom Input
        </button>
        {showInput && (
          <textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Enter custom test input..."
            className="w-full bg-dark-900 text-dark-100 text-sm font-mono px-4 pb-3 resize-none outline-none border-t border-dark-700 h-24"
          />
        )}
      </div>
    </div>
  );
}
