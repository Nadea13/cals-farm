"use client";

import { Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionInstanceLike;

interface ThaiVoiceInputButtonProps {
  onTranscript: (text: string) => void;
  label?: string;
}

export function ThaiVoiceInputButton({ onTranscript, label = "พูดภาษาไทย" }: ThaiVoiceInputButtonProps) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    setSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recRef.current?.stop();
    };
  }, []);

  if (!supported) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-2 py-1 text-xs text-[var(--text-muted)]"
        title="เบราว์เซอร์นี้ยังไม่รองรับการพิมพ์ด้วยเสียงภาษาไทย"
      >
        <MicOff aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
        ไม่รองรับเสียง
      </span>
    );
  }

  const toggleListen = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "th-TH";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript?.trim();
      if (text) onTranscript(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleListen}
      className={`btn-field min-h-[36px] px-3 py-1 text-xs ${
        listening ? "btn-danger border-[var(--semantic-negative)]" : "btn-ghost"
      }`}
      title="กดแล้วพูดรายการเป็นภาษาไทย"
    >
      <Mic aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
      <span>{listening ? "กำลังรับเสียง" : label}</span>
    </button>
  );
}
