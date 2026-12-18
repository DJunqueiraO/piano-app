import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Note, PlayMode } from '../../../../models/Models'
import { PianoAudioContext } from '../../../../utils/piano_audio_context/PianoAudioContext'
import './MidiNoteGuide.css'

type MidiNoteGuideProps = {
  notes: Note[]
  play_mode: PlayMode
  speed: number
  upper: number
  on_targets_change: (targets: Map<number, string>, next_pitches?: Set<number>) => void
}

const VISIBLE_WINDOW_MS = 7000
const STRIKE_POSITION = 10
const MAX_VISIBLE_NOTES = 300

const note_names = [
  'C - Dó', 'C# - Dó#', 'D - Ré', 'D# - Ré#', 'E - Mi', 'F - Fá',
  'F# - Fá#', 'G - Sol', 'G# - Sol#', 'A - Lá', 'A# - Lá#', 'B - Si'
]

const get_note_color = (pitch: number) => (
  Note.get_color(Note.get_character(pitch).replace(/\d+$/, ''))
)

export function MidiNoteGuide({
  notes,
  play_mode,
  speed,
  upper,
  on_targets_change
}: MidiNoteGuideProps) {
  const [current_index, set_current_index] = useState(PianoAudioContext.get_current_note())
  const [current_revision, set_current_revision] = useState(0)
  const playback_started = useRef(false)
  const track_ref = useRef<HTMLDivElement | null>(null)
  const notes_layer_ref = useRef<HTMLDivElement | null>(null)
  const note_on_events = useMemo(
    () => notes.filter(note => note.type === 'noteOn'),
    [notes]
  )
  const safe_index = Math.min(Math.max(current_index, 0), note_on_events.length)
  const current_note = note_on_events[safe_index]
  const anchor_time = current_note?.time || 0
  const is_playing = play_mode.name === 'play'
  const clock_ref = useRef({
    midi_time: anchor_time,
    wall_time: performance.now(),
    speed,
    is_playing,
    current_index: safe_index
  })

  const sync_clock = useCallback((
    next_index: number,
    next_speed: number,
    next_is_playing: boolean
  ) => {
    const now = performance.now()
    const clock = clock_ref.current
    const elapsed_time = clock.is_playing
      ? Math.max(0, now - clock.wall_time) * clock.speed
      : 0
    const estimated_time = clock.midi_time + elapsed_time
    const next_note = note_on_events[next_index]
    const sought_back = next_index < clock.current_index

    clock_ref.current = {
      midi_time: sought_back
        ? next_note?.time || 0
        : Math.max(estimated_time, next_note?.time || 0),
      wall_time: now,
      speed: next_speed,
      is_playing: next_is_playing,
      current_index: next_index
    }
  }, [note_on_events])

  useEffect(() => {
    const initial_index = PianoAudioContext.get_current_note()
    set_current_index(initial_index)
    sync_clock(initial_index, speed, is_playing)
    return PianoAudioContext.subscribe_current_note(next_index => {
      if (is_playing) playback_started.current = true
      sync_clock(next_index, clock_ref.current.speed, clock_ref.current.is_playing)
      set_current_index(next_index)
      set_current_revision(revision => revision + 1)
    })
  }, [note_on_events, speed, is_playing, sync_clock])

  useEffect(() => {
    playback_started.current = false
  }, [is_playing])

  useEffect(() => {
    sync_clock(safe_index, speed, is_playing)
  }, [safe_index, speed, is_playing, sync_clock])

  useEffect(() => () => on_targets_change(new Map()), [on_targets_change])

  const visible_notes = useMemo(() => {
    let low = 0
    let high = note_on_events.length
    const latest_time = anchor_time + VISIBLE_WINDOW_MS * speed
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (middle < safe_index || note_on_events[middle].time < anchor_time) {
        low = middle + 1
      }
      else high = middle
    }
    if (safe_index >= note_on_events.length) return []
    const visible: Note[] = []
    for (let index = low; index < note_on_events.length; index += 1) {
      if (note_on_events[index].time > latest_time || visible.length >= MAX_VISIBLE_NOTES) break
      visible.push(note_on_events[index])
    }
    return visible
  }, [anchor_time, note_on_events, safe_index, speed])

  useEffect(() => {
    const targets = new Map<number, string>()
    visible_notes.forEach(note => {
      targets.set(note.noteNumber, get_note_color(note.noteNumber))
    })

    let next_index = safe_index
    if (is_playing && playback_started.current && safe_index < note_on_events.length) {
      const current_time = note_on_events[safe_index].time
      while (
        next_index < note_on_events.length &&
        note_on_events[next_index].time <= current_time
      ) {
        next_index += 1
      }
    }

    const next_pitches = new Set<number>()
    const next_time = note_on_events[next_index]?.time
    while (
      next_index < note_on_events.length &&
      note_on_events[next_index].time === next_time
    ) {
      next_pitches.add(note_on_events[next_index].noteNumber)
      next_index += 1
    }

    on_targets_change(targets, next_pitches)
  }, [
    current_index,
    current_revision,
    is_playing,
    note_on_events,
    on_targets_change,
    safe_index,
    upper,
    visible_notes
  ])

  useEffect(() => {
    const track = track_ref.current
    const notes_layer = notes_layer_ref.current
    if (!track || !notes_layer) return

    let frame = 0
    const update_position = () => {
      const clock = clock_ref.current
      const elapsed = clock.is_playing
        ? Math.max(0, performance.now() - clock.wall_time) * clock.speed
        : 0
      const midi_time = clock.midi_time + elapsed
      const distance = (midi_time - anchor_time) / (VISIBLE_WINDOW_MS * speed) *
        track.clientWidth * (100 - STRIKE_POSITION) / 100
      notes_layer.style.transform = `translate3d(${-distance}px, 0, 0)`
      if (clock.is_playing) frame = requestAnimationFrame(update_position)
    }
    update_position()
    return () => cancelAnimationFrame(frame)
  }, [anchor_time, is_playing, speed, safe_index])

  return (
    <div className='MidiNoteGuide' aria-label='MIDI note guide'>
      <div className='MidiNoteGuideTrack' ref={track_ref}>
        <div className='MidiNoteGuideStrike' aria-hidden='true'/>
        <div className='MidiNoteGuideNotes' ref={notes_layer_ref}>
          {visible_notes.map((note, note_index) => {
            const position = STRIKE_POSITION +
              (note.time - anchor_time) / (VISIBLE_WINDOW_MS * speed) *
              (100 - STRIKE_POSITION)
            const color = get_note_color(note.noteNumber)
            const style = {
              left: `${position}%`,
              '--note-color': color
            } as CSSProperties
            return (
              <span
                key={`${note_index}-${note.time}-${note.noteNumber}`}
                className='MidiNoteGuideNote'
                style={style}
                title={Note.get_character(note.noteNumber)}>
                {note_names[note.noteNumber % 12]}
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
