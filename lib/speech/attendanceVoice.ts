"use client";

export type AttendanceVoiceType = "TEACHER" | "STUDENT";

const ATTENDANCE_VOICE_TEXT: Record<AttendanceVoiceType, string> = {
  TEACHER: "Hazrat, aapki attendance lag gayi hai.",
  STUDENT: "Bachchon ki attendance successfully lag gayi hai.",
};

let lastPlayedKey = "";
let lastPlayedAt = 0;

function pickPreferredHindiVoice(
  synth: SpeechSynthesis,
): SpeechSynthesisVoice | null {
  const voices = synth.getVoices();
  if (!voices || voices.length === 0) return null;

  const hindiVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().startsWith("hi"),
  );
  if (hindiVoices.length > 0) {
    return (
      hindiVoices.find((voice) =>
        /google|microsoft|natural|neural|swara|madhur|lekha/i.test(voice.name),
      ) ?? hindiVoices[0]
    );
  }

  return (
    voices.find((voice) => voice.lang.toLowerCase().startsWith("en-in")) ?? null
  );
}

/**
 * Plays non-blocking Hindi/Hinglish speech confirmation after successful
 * attendance submission. Safe if SpeechSynthesis is unavailable or blocked.
 */
export function speakAttendanceConfirmation(type: AttendanceVoiceType): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  const now = Date.now();
  const dedupeKey = type;
  if (lastPlayedKey === dedupeKey && now - lastPlayedAt < 1200) {
    return;
  }
  lastPlayedKey = dedupeKey;
  lastPlayedAt = now;

  try {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(ATTENDANCE_VOICE_TEXT[type]);
    utterance.lang = "hi-IN";
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    const preferredVoice = pickPreferredHindiVoice(synth);
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    synth.cancel();
    synth.speak(utterance);
  } catch {
    // Ignore blocked or unsupported browser SpeechSynthesis errors.
  }
}
