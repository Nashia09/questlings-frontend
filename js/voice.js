// Voice in and out, using the browser's own Web Speech API (no library, no key).
// - Listening works in Chrome, Edge and Safari. Chrome sends the audio to Google's speech
//   service to turn it into text. Firefox can't listen, so the assistant also takes typing.
// - Speaking (reading replies aloud) works in every modern browser.
const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
const CAN_LISTEN = Boolean(SpeechRecognitionAPI);
const CAN_SPEAK = 'speechSynthesis' in window;

// One listening session: starts, reports words as they're heard, ends with the final text.
// handlers: onStart, onSpeech (sound detected), onInterim(text), onEnd(finalText), onError(code)
function createListener(handlers) {
  if (!CAN_LISTEN) return null;
  const recognition = new SpeechRecognitionAPI();
  recognition.lang = 'en-GB';
  recognition.interimResults = true; // show words while the parent is still talking
  recognition.continuous = false; // stop by itself after a pause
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
  // Codes include "not-allowed" (microphone blocked), "no-speech", "audio-capture" and "network".
  recognition.onerror = (event) => handlers.onError?.(event.error);
  recognition.onend = () => handlers.onEnd?.(finalText.trim());

  return {
    start() {
      try {
        recognition.start();
      } catch {
        // Already listening: nothing to do.
      }
    },
    stop: () => recognition.stop(), // finish and keep what was heard
    abort: () => recognition.abort(), // finish and throw it away
  };
}

// A clear British voice if the device has one.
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

if (CAN_SPEAK) speechSynthesis.getVoices(); // some browsers load the voice list lazily

// Read text aloud; onEnd runs when it finishes (or straight away if speaking isn't possible).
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
