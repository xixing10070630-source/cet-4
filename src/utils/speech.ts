export interface SpeechAvailability {
  supported: boolean;
  hasEnglishVoice: boolean;
}

export function checkSpeechAvailability(): SpeechAvailability {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { supported: false, hasEnglishVoice: false };
  }
  try {
    const voices = window.speechSynthesis.getVoices();
    const hasEnglishVoice =
      voices.length === 0 ||
      voices.some((v) => v.lang.toLowerCase().startsWith('en'));
    return { supported: true, hasEnglishVoice };
  } catch {
    return { supported: false, hasEnglishVoice: false };
  }
}

export function speakWord(word: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    const voices = synth.getVoices();
    const usVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en-us'));
    const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (usVoice) {
      utterance.voice = usVoice;
      utterance.lang = usVoice.lang;
    } else if (enVoice) {
      utterance.voice = enVoice;
      utterance.lang = enVoice.lang;
    } else {
      utterance.lang = 'en-US';
    }
    utterance.rate = 0.9;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
