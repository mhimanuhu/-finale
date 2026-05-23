/**
 * Shared voice service for StadiumIQ.
 * Wraps the Web Speech API so all components speak consistently.
 */

export const speak = (text, options = {}) => {
  if (!text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = options.lang || 'en-IN';
  u.rate = options.rate || 0.9;
  u.pitch = options.pitch || 1.1;
  u.volume = options.volume || 1;
  window.speechSynthesis.speak(u);
};

export const stopSpeaking = () => {
  window.speechSynthesis.cancel();
};
