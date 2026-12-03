import { getBcp47ForLanguage } from '../constants/languages';

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function speakText(
  text: string,
  languageName: string,
  rate = 0.95,
  onEnd?: () => void,
  onError?: () => void
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    onError?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const bcp47 = getBcp47ForLanguage(languageName);
    utterance.lang = bcp47;
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(bcp47.slice(0, 2).toLowerCase()));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    if (onEnd) utterance.onend = onEnd;
    if (onError) utterance.onerror = () => onError();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onError?.();
    return false;
  }
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}
