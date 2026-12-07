import { useCallback, useEffect, useRef, useState } from 'react';

export type ReadSpeed = 'normal' | 'slow';

export function useReadAloud() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speed, setSpeed] = useState<ReadSpeed>('normal');
  const [autoRead, setAutoRead] = useState<boolean>(false);
  const [supported, setSupported] = useState<boolean>(false);
  const ukVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const pickUkVoice = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    // Prefer genuine UK English voices (en-GB) for Northern Ireland classroom clarity
    const preferred =
      voices.find((v) => v.lang === 'en-GB' && /Daniel|Serena|Martha|Arthur|Google UK English/i.test(v.name)) ||
      voices.find((v) => v.lang === 'en-GB') ||
      voices.find((v) => v.lang.startsWith('en-IE')) ||
      voices.find((v) => v.lang.startsWith('en'));

    ukVoiceRef.current = preferred || null;
    return ukVoiceRef.current;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSupported(false);
      return;
    }
    setSupported(true);
    pickUkVoice();
    const handleVoicesChanged = () => {
      pickUkVoice();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
      window.speechSynthesis.cancel();
    };
  }, [pickUkVoice]);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (rawText: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      // Clean mathematical symbols so UK TTS pronounces them naturally for primary pupils
      const cleaned = rawText
        .replace(/−/g, ' minus ')
        .replace(/×/g, ' times ')
        .replace(/÷/g, ' divided by ')
        .replace(/°C/g, ' degrees Celsius')
        .replace(/°/g, ' degrees')
        .replace(/cm²/g, ' square centimetres')
        .replace(/\bcm\b/g, ' centimetres')
        .replace(/£(\d+)\.(\d{2})/g, '$1 pounds $2 pence')
        .replace(/£(\d+)/g, '$1 pounds')
        .replace(/(\d+)p\b/g, '$1 pence');

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = 'en-GB';
      utterance.rate = speed === 'slow' ? 0.72 : 0.98;
      utterance.pitch = 1.0;

      const voice = ukVoiceRef.current || pickUkVoice();
      if (voice) utterance.voice = voice;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [speed, pickUkVoice]
  );

  return {
    supported,
    isSpeaking,
    speed,
    setSpeed,
    autoRead,
    setAutoRead,
    speak,
    stop,
  };
}
