import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Square,
  Volume2,
} from 'lucide-react';
import { getBcp47ForLanguage, SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import {
  analyzePronunciation,
  generatePronunciationPhrases,
  type PronunciationAnalysisResponse,
  type PronunciationPhraseItem,
} from '../services/aiService';
import { isSpeechSynthesisSupported, speakText } from '../utils/speech';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: {
    [index: number]: SpeechRecognitionResultLike;
  };
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (
    (w.SpeechRecognition as (new () => SpeechRecognitionLike) | undefined) ??
    (w.webkitSpeechRecognition as (new () => SpeechRecognitionLike) | undefined) ??
    null
  );
}

export function PronunciationPage() {
  const { profile, recordActivity } = useApp();

  const [language, setLanguage] = useState(profile?.targetLanguage || 'Spanish');
  const [targetText, setTargetText] = useState('Buenos días, ¿cómo puedo llegar a la estación?');
  const [speed, setSpeed] = useState<number>(0.95);
  const [phrases, setPhrases] = useState<PronunciationPhraseItem[]>([]);
  const [loadingPhrases, setLoadingPhrases] = useState(false);

  const [analysis, setAnalysis] = useState<PronunciationAnalysisResponse | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real browser MediaRecorder + SpeechRecognition state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [spokenTranscript, setSpokenTranscript] = useState<string>('');
  const [micNote, setMicNote] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const ttsSupported = isSpeechSynthesisSupported();
  const speechRecAvailable = Boolean(getSpeechRecognitionCtor());
  const recorderSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
    };
  }, [recordedAudioUrl]);

  const loadSamplePhrases = async () => {
    setLoadingPhrases(true);
    setError(null);
    try {
      const res = await generatePronunciationPhrases(language);
      setPhrases(res.phrases || []);
      if (res.phrases?.[0]?.text) {
        setTargetText(res.phrases[0].text);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load practice phrases.');
    } finally {
      setLoadingPhrases(false);
    }
  };

  const handleAnalyze = async (transcriptOverride?: string) => {
    if (!targetText.trim()) return;
    setLoadingAnalysis(true);
    setError(null);
    try {
      const transcriptToUse =
        transcriptOverride !== undefined ? transcriptOverride : spokenTranscript;
      const res = await analyzePronunciation({
        language,
        text: targetText.trim(),
        spokenTranscript: transcriptToUse,
      });
      setAnalysis(res);
      await recordActivity({
        type: 'pronunciation',
        title: `Pronunciation Practice (${language})`,
        language,
        xpEarned: 20,
        detail: targetText.trim().slice(0, 70),
        minutesStudied: 4,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pronunciation analysis failed.');
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const startRecording = async () => {
    setMicNote(null);
    setError(null);
    setSpokenTranscript('');

    if (!recorderSupported) {
      setMicNote('Your browser does not support microphone audio recording.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
        setRecordedAudioUrl(URL.createObjectURL(blob));
      };

      recorder.start();
      setIsRecording(true);

      // Start browser SpeechRecognition alongside recording if supported
      const RecCtor = getSpeechRecognitionCtor();
      if (RecCtor) {
        const rec = new RecCtor();
        rec.lang = getBcp47ForLanguage(language);
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (event) => {
          const text = event.results?.[0]?.[0]?.transcript || '';
          setSpokenTranscript(text);
          if (text) {
            void handleAnalyze(text);
          }
        };
        rec.onerror = (ev) => {
          setMicNote(
            `Audio recorded, but browser speech recognition could not transcribe (${ev.error || 'unavailable'}). You can still listen to your recording and review phonetic guidance.`
          );
        };
        rec.start();
        recognitionRef.current = rec;
      } else {
        setMicNote(
          'Browser speech-to-text recognition is unavailable in this browser. Your voice audio is still recorded for playback comparison.'
        );
      }
    } catch {
      setMicNote(
        'Microphone permission was denied or no microphone is available. You can still play native pronunciation and study phonetic breakdowns.'
      );
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Pronunciation Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Hear native speech synthesis, study IPA &amp; syllable stress, and record your own voice to compare.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSamplePhrases}
          disabled={loadingPhrases}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer self-start whitespace-nowrap"
        >
          {loadingPhrases ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          <span>Load {language} Phrases</span>
        </button>
      </div>

      {/* Main Studio Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Practice Language
            </span>
            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setAnalysis(null);
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Playback Speed
            </span>
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value={0.7}>0.7x (Slow &amp; Clear)</option>
              <option value={0.95}>0.95x (Natural Pace)</option>
              <option value={1.1}>1.1x (Conversational)</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Word or Sentence to Practice
          </span>
          <textarea
            rows={2}
            value={targetText}
            onChange={(e) => setTargetText(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-base font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          {ttsSupported ? (
            <button
              type="button"
              onClick={() => speakText(targetText, language, speed)}
              disabled={!targetText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4" />
              <span>Play Model Audio</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              Speech synthesis is not supported by this browser.
            </span>
          )}

          {!isRecording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              <Mic className="w-4 h-4" />
              <span>Record My Voice</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              <Square className="w-4 h-4" />
              <span>Stop Recording</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={loadingAnalysis || !targetText.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
          >
            {loadingAnalysis && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Get Phonetic Breakdown</span>
          </button>
        </div>

        {/* Recorded Playback & Speech Recognition Status */}
        {(recordedAudioUrl || spokenTranscript || micNote) && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            {recordedAudioUrl && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5 text-indigo-600" />
                  Your Recording:
                </span>
                <audio controls src={recordedAudioUrl} className="h-9 max-w-full" />
              </div>
            )}

            {spokenTranscript && (
              <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 text-sm">
                <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  Browser Speech Transcript:{' '}
                </span>
                <span className="text-slate-900 dark:text-white">{spokenTranscript}</span>
              </div>
            )}

            {micNote && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{micNote}</span>
              </div>
            )}

            {!speechRecAvailable && !micNote && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Note: Automated speech-to-text scoring requires browser SpeechRecognition support; phonetic guidance remains available below.
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {/* Phonetic Guidance Results */}
      {analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Phonetics &amp; Rhythm
            </h2>
            <div>
              <div className="text-xs text-slate-400">IPA Transcription</div>
              <div className="mt-1 font-mono text-base text-indigo-600 dark:text-indigo-400">
                {analysis.phoneticIpa}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Syllable Stress Guide</div>
              <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                {analysis.syllableBreakdown}
              </div>
            </div>
            {analysis.transcriptFeedback && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs text-slate-400">Transcript Comparison</div>
                <div className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {analysis.transcriptFeedback}
                </div>
                {analysis.matchSummary && (
                  <div className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {analysis.matchSummary}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
              Articulation Tips
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {analysis.articulationTips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 mt-0.5 tabular-nums">
                    0{i + 1}.
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Sample Practice Phrases */}
      {phrases.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Suggested {language} Practice Phrases
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {phrases.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTargetText(p.text);
                  setAnalysis(null);
                }}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition-colors cursor-pointer space-y-1"
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{p.text}</div>
                <div className="text-xs text-indigo-600 dark:text-indigo-400">{p.translation}</div>
                <div className="text-xs font-mono text-slate-400">{p.phonetic}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">{p.tip}</div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
