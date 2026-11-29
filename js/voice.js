const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
const CAN_LISTEN = Boolean(SpeechRecognitionAPI);
const CAN_SPEAK = 'speechSynthesis' in window;

function createListener(handlers) {
  if (!CAN_LISTEN) return null;
  const recognition = new SpeechRecognitionAPI();
  recognition.lang = 'en-GB';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalText = '';
  recognition.onstart = () => {
    finalText = '';
    handlers.onStart?.();
  };
  recognition.onspeechstart = () => handlers.onSpeech?.();
  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) finalText += result[0].transcript;
      else interim += result[0].transcript;
    }
    handlers.onInterim?.(`${finalText}${interim}`.trim());
  };
  recognition.onerror = (event) => handlers.onError?.(event.error);
  recognition.onend = () => handlers.onEnd?.(finalText.trim());

  return {
    start() {
      try {
        recognition.start();
      } catch {}
    },
    stop: () => recognition.stop(),
    abort: () => recognition.abort(),
  };
}

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  const british = voices.filter((voice) => voice.lang === 'en-GB');
  return (
    british.find((voice) => /natural|neural|google|serena|kate|daniel|libby|sonia/i.test(voice.name)) ||
    british[0] ||
    voices.find((voice) => voice.lang.startsWith('en')) ||
    null
  );
}

if (CAN_SPEAK) speechSynthesis.getVoices();

function speak(text, onEnd) {
  if (!CAN_SPEAK || !text) {
    onEnd?.();
    return;
  }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = pickVoice();
  utterance.lang = 'en-GB';
  utterance.rate = 1.04;
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if (CAN_SPEAK) speechSynthesis.cancel();
}
