import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Languages,
  Loader2,
  Upload,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import {
  translateDocumentText,
  type DocumentTranslationResponse,
} from '../services/aiService';
import type { TranslationStyle } from '../types';

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.csv', '.json', '.html', '.srt'];
const MAX_FILE_BYTES = 500 * 1024; // 500 KB
const MAX_CHARS = 30000;

export function DocumentsPage() {
  const { profile, recordActivity } = useApp();

  const [fileName, setFileName] = useState<string>('');
  const [originalText, setOriginalText] = useState<string>('');
  const [sourceLanguage, setSourceLanguage] = useState('Auto-detect');
  const [targetLanguage, setTargetLanguage] = useState(profile?.targetLanguage || 'Spanish');
  const [style, setStyle] = useState<TranslationStyle>('neutral');

  const [result, setResult] = useState<DocumentTranslationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) return;

    const lower = file.name.toLowerCase();
    const extValid = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!extValid) {
      setError(
        `Unsupported file "${file.name}". Please upload plain-text formats (${ALLOWED_EXTENSIONS.join(', ')}), or paste text directly.`
      );
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError(
        `File "${file.name}" is ${(file.size / 1024).toFixed(0)} KB, which exceeds the 500 KB upload limit.`
      );
      e.target.value = '';
      return;
    }

    try {
      let text = await file.text();
      if (lower.endsWith('.html')) {
        const doc = new DOMParser().parseFromString(text, 'text/html');
        text = doc.body?.textContent?.trim() || text;
      }
      if (!text.trim()) {
        setError('The uploaded file appears to be empty.');
        return;
      }
      if (text.length > MAX_CHARS) {
        setError(
          `Extracted text is ${text.length.toLocaleString()} characters (limit: ${MAX_CHARS.toLocaleString()}). Truncated to fit.`
        );
        text = text.slice(0, MAX_CHARS);
      }
      setFileName(file.name);
      setOriginalText(text);
      setResult(null);
    } catch {
      setError('Could not read text from the selected file.');
    }
  };

  const handleTranslateDoc = async () => {
    if (!originalText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await translateDocumentText({
        text: originalText.trim(),
        sourceLanguage,
        targetLanguage,
        style,
      });
      setResult(res);
      await recordActivity({
        type: 'document',
        title: `Document Translated (${fileName || 'Text Excerpt'})`,
        language: targetLanguage,
        xpEarned: 30,
        detail: `${originalText.length.toLocaleString()} chars → ${targetLanguage}`,
        minutesStudied: 5,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document translation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    if (!result?.translatedText) return;
    const blob = new Blob([result.translatedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const baseName = fileName ? fileName.replace(/\.[^.]+$/, '') : 'linguabridge-translation';
    a.href = url;
    a.download = `${baseName}_${targetLanguage.toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Document Translation
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Upload readable text documents (.txt, .md, .csv, .json, .html, .srt up to 500 KB) and compare original vs translated content side by side.
        </p>
      </div>

      {/* Upload & Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/30 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 transition-colors cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{fileName ? `Uploaded: ${fileName}` : 'Upload Text Document'}</span>
            <input
              type="file"
              accept=".txt,.md,.csv,.json,.html,.srt"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Source language"
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="Auto-detect">Auto-detect</option>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>

            <span className="text-xs text-slate-400">→</span>

            <select
              aria-label="Target language"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Tone"
              value={style}
              onChange={(e) => setStyle(e.target.value as TranslationStyle)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="neutral">Neutral Tone</option>
              <option value="formal">Formal Tone</option>
              <option value="informal">Informal Tone</option>
            </select>

            <button
              type="button"
              onClick={handleTranslateDoc}
              disabled={loading || !originalText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
              <span>Translate Document</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {/* Side-by-Side Document Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col min-h-[380px]">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <FileText className="w-4 h-4 text-slate-400" />
              <span>Original Document</span>
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {originalText.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
            </span>
          </div>
          <textarea
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value.slice(0, MAX_CHARS))}
            placeholder="Upload a document above or paste document text here..."
            className="flex-1 w-full bg-transparent text-sm text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none resize-none"
          />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col min-h-[380px]">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Translated ({targetLanguage})
            </div>
            {result && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .txt</span>
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Translating document...</span>
            </div>
          ) : result ? (
            <div className="flex-1 overflow-y-auto text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {result.translatedText}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              Translated document content will appear side by side here.
            </div>
          )}
        </div>
      </div>

      {/* Document Summary & Key Terms */}
      {result && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-2">
              Document Summary ({result.detectedLanguage})
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {result.summary}
            </p>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-2">
              Extracted Key Terms
            </h2>
            {result.keyTerms?.length ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.keyTerms.map((kt, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{kt.term}</span>
                    <span className="text-indigo-600 dark:text-indigo-400">{kt.translation}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No key terms highlighted.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
