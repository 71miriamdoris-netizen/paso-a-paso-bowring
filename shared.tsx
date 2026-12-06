'use client'

import { useEffect, useRef, useState } from 'react'

export type Phrase = { id: string; spanish: string; english: string; source: 'charla' | 'reunión'; mastered: boolean; date: string }
export type Progress = { phrases: Phrase[]; level: string; days: string[] }
export const initialProgress: Progress = { phrases: [], level: 'A1', days: [] }
const storageKey = 'tuvoz-progress-v1'

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(initialProgress)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => { try { const stored = localStorage.getItem(storageKey); if (stored) { const parsed = JSON.parse(stored); if (Array.isArray(parsed.phrases) && Array.isArray(parsed.days)) setProgress({ ...initialProgress, ...parsed }) } } catch {} setLoaded(true) }, [])
  useEffect(() => { if (loaded) { try { localStorage.setItem(storageKey, JSON.stringify(progress)) } catch {} } }, [progress, loaded])
  function addPhrase(phrase: Omit<Phrase, 'id' | 'date' | 'mastered'>, mastered = false) {
    const day = new Date().toLocaleDateString('en-CA')
    setProgress(p => ({ ...p, days: [...new Set([...p.days, day])], phrases: p.phrases.some(x => x.english.toLowerCase() === phrase.english.toLowerCase()) ? p.phrases.map(x => x.english.toLowerCase() === phrase.english.toLowerCase() ? { ...x, mastered: x.mastered || mastered } : x) : [{ ...phrase, id: crypto.randomUUID(), date: day, mastered }, ...p.phrases] }))
  }
  function markMastered(english: string) { setProgress(p => ({ ...p, phrases: p.phrases.map(x => x.english === english ? { ...x, mastered: true } : x) })) }
  function levelUp() { setProgress(p => ({ ...p, level: ['A1','A2','B1','B2','C1'][Math.min(['A1','A2','B1','B2','C1'].indexOf(p.level) + 1, 4)], days: [...new Set([...p.days, new Date().toLocaleDateString('en-CA')])] })) }
  return { progress, addPhrase, markMastered, levelUp }
}

export function streak(days: string[]) { const unique = new Set(days); const date = new Date(); let count = 0; if (!unique.has(date.toLocaleDateString('en-CA'))) date.setDate(date.getDate() - 1); while (unique.has(date.toLocaleDateString('en-CA'))) { count++; date.setDate(date.getDate() - 1) } return count }
export async function askGemini<T>(payload: object): Promise<T> { const response = await fetch('/api/gemini', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Ocurrió un error.'); return data as T }
export function speak(text: string, rate = 1, onEnd?: () => void) { if (!('speechSynthesis' in window)) { onEnd?.(); return }; window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(text); utterance.lang = 'en-US'; utterance.rate = rate; if (onEnd) utterance.onend = onEnd; const voice = window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('en-us')); if (voice) utterance.voice = voice; window.speechSynthesis.speak(utterance) }

type SpeechResult = { isFinal: boolean; [index: number]: { transcript: string } }
type SpeechEvent = { resultIndex: number; results: ArrayLike<SpeechResult> }
type Recognition = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: SpeechEvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void }
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
export function useSpeech() {
  const ref = useRef<Recognition | null>(null); const active = useRef(false)
  const [listening, setListening] = useState(false); const [speechError, setSpeechError] = useState('')
  useEffect(() => () => { active.current = false; ref.current?.stop() }, [])
  function stop() { active.current = false; ref.current?.stop(); setListening(false) }
  function start(lang: string, onText: (text: string) => void, continuous = false) {
    const Ctor = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition
    if (!Ctor) { setSpeechError('Tu navegador no admite reconocimiento de voz. Puedes escribir tu respuesta.'); return }
    if (ref.current && active.current) { stop(); return }
    setSpeechError(''); const recognition = new Ctor(); ref.current = recognition; active.current = true; recognition.lang = lang; recognition.continuous = continuous; recognition.interimResults = false
    recognition.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim()) }
    recognition.onerror = e => { if (e.error !== 'no-speech') { active.current = false; setListening(false); setSpeechError(e.error === 'not-allowed' ? 'Permite el acceso al micrófono en tu navegador.' : 'No se pudo usar el micrófono. Inténtalo de nuevo.') } }
    recognition.onend = () => { if (continuous && active.current) { try { recognition.start() } catch { active.current = false; setListening(false) } } else { active.current = false; setListening(false) } }
    try { recognition.start(); setListening(true) } catch { active.current = false; setSpeechError('No se pudo iniciar el micrófono.') }
  }
  return { start, stop, listening, speechError }
}
