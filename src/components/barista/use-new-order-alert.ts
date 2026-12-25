"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isFreshOrder, type Board } from "@/lib/board";

const SOUND_KEY = "moita:v1:sound";
const TITLE = "Barista panosu";

function readPreference(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

function savePreference(isOn: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, isOn ? "on" : "off");
  } catch {
    // Tercih bu oturumda geçerli kalır.
  }
}

/**
 * iPhone ve iPad sessiz moddayken web sesini kısar; "playback" bunu aşar (Safari 16.4+).
 * Yan etkisi: cihazda çalan müzik durabilir, bu yüzden yalnızca ses açıkken kullanılır.
 */
function setAudioSession(type: "playback" | "auto") {
  const { audioSession } = navigator as Navigator & {
    audioSession?: { type: string };
  };
  if (audioSession) audioSession.type = type;
}

/** İki tonlu kısa bip. */
function beep(context: AudioContext) {
  for (const [frequency, offset] of [
    [880, 0],
    [1175, 0.18],
  ] as const) {
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.5, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.18);
  }
}

export type SoundState = "off" | "blocked" | "on";

export function useNewOrderAlert(board: Board) {
  const [sound, setSound] = useState<SoundState>("off");
  const contextRef = useRef<AudioContext | null>(null);
  const isOnRef = useRef(false);
  const seenRef = useRef<Set<string> | null>(null);

  /** Tarayıcı sesi ancak bir dokunuştan sonra açar. */
  const startAudio = useCallback(async () => {
    setAudioSession("playback");
    const context = (contextRef.current ??= new AudioContext());
    context.onstatechange = () => {
      if (isOnRef.current) {
        setSound(context.state === "running" ? "on" : "blocked");
      }
    };
    setSound(context.state === "running" ? "on" : "blocked");
    // Dokunuş olmadan resume() hiç sonuçlanmayabilir; durumu onstatechange bildirir.
    await context.resume();
    return context;
  }, []);

  useEffect(() => {
    if (readPreference()) {
      isOnRef.current = true;
      startAudio().catch(() => setSound("blocked"));
    }
    const unlock = () => {
      const context = contextRef.current;
      if (isOnRef.current && context && context.state !== "running") {
        context.resume().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      contextRef.current?.close().catch(() => {});
      contextRef.current = null;
    };
  }, [startAudio]);

  const toggleSound = useCallback(async () => {
    if (isOnRef.current && contextRef.current?.state === "running") {
      isOnRef.current = false;
      savePreference(false);
      setAudioSession("auto");
      setSound("off");
      return;
    }
    isOnRef.current = true;
    savePreference(true);
    try {
      // Barista sesin çalıştığını hemen duysun.
      beep(await startAudio());
    } catch {
      setSound("blocked");
    }
  }, [startAudio]);

  useEffect(() => {
    const seen = seenRef.current;
    const all = [...board.active, ...board.closed];
    // İlk açılışta zaten bekleyenler için ses çalmaz.
    seenRef.current = new Set([...(seen ?? []), ...all.map((o) => o.id)]);
    if (!seen) return;
    if (!board.active.some((o) => isFreshOrder(o) && !seen.has(o.id))) return;
    if (isOnRef.current && contextRef.current?.state === "running") {
      beep(contextRef.current);
    }
    navigator.vibrate?.([200, 100, 200]);
  }, [board]);

  const freshCount = board.active.filter(isFreshOrder).length;
  useEffect(() => {
    document.title = freshCount > 0 ? `(${freshCount}) Yeni sipariş` : TITLE;
  }, [freshCount]);

  return { sound, toggleSound };
}
