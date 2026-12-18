import { 
    AnimateKeyButton,
    ClearButtons
} from '../../../utils/Utils'
import { KeyButton, Grid, KeyButtonProps, GridProps } from '../../../components/Components'
import './Piano.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Note, KeyboardProps, PlayMode } from '../../../models/Models'
import { PianoAudioContext } from '../../../utils/piano_audio_context/PianoAudioContext'
import { Keyboards } from '../../../keyboards/Keyboards'

export type PianoProps = KeyboardProps & GridProps & {
    player_muted?: {get: () => boolean | undefined}
    game_mode?: boolean
}

const is_numpad_chord_key = (event: KeyboardEvent | React.KeyboardEvent) => (
    /^Numpad[1-9]$/.test(event.code) &&
    (event.getModifierState('NumLock') || /^[1-9]$/.test(event.key))
)

const blocks_piano_keyboard = (target: EventTarget | null, code: string) => {
    if (target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) {
        return true
    }
    if (!(target instanceof HTMLInputElement)) {
        return false
    }
    return target.type !== 'checkbox' || code === 'Space'
}

export function Piano(props: PianoProps) {

    const [audio_context] = useState(() => new PianoAudioContext())
    const props_ref = useRef(props)
    props_ref.current = props
    const [chord_intervals, set_chord_intervals] = useState<number[]>([])
    const held_notes = useRef(new Map<string, {
        voices: Array<() => void>
        code: string
        key: string
    }>())
    const pressed_game_notes = useRef(new Map<string, number>())
    const selected_keyboard = props.keyboard.get() || ''
    const is_keyboard_layout = selected_keyboard.startsWith('Keyboard')

    const refresh = useCallback(() => {
        const current_props = props_ref.current
        PianoAudioContext.cancel_animation_frame()
        const mode = current_props.play_mode.get()?.name || ''
        if(mode === 'play') {
            audio_context.auto_play(
                current_props,
                () => props_ref.current,
                () => Boolean(props_ref.current.player_muted?.get())
            )
        } 
        if(mode === 'pause' || mode === 'next' || mode === 'back') {
            audio_context.wait({
                props: current_props,
                muted: Boolean(current_props.player_muted?.get())
            })
        }
        if(mode === 'mute') {
            audio_context.wait(
                {
                    props: current_props,
                    muted: true
                }
            )
        }
    }, [audio_context])

    const try_advance_game_step = (pressed_pitches: Iterable<number>) => {
        const play_mode = props.play_mode.get()
        if (!props.game_mode || play_mode?.name !== 'pause') return

        const note_on_events = props.play_notes?.get()
            ?.filter(note => note.type === 'noteOn') || []
        const current_index = PianoAudioContext.get_current_note()
        const current_note = note_on_events[current_index]
        if (!current_note) return

        const expected_pitches = new Set<number>()
        let next_index = current_index
        while (
            next_index < note_on_events.length &&
            note_on_events[next_index].time === current_note.time
        ) {
            expected_pitches.add(note_on_events[next_index].noteNumber)
            next_index += 1
        }

        const pressed = new Set(pressed_pitches)
        if (![...expected_pitches].every(pitch => pressed.has(pitch))) return

        PianoAudioContext.set_current_note(next_index)
        ClearButtons({keyboard: props.keyboard.get()})
        props.play_mode.set(new PlayMode({
            ...play_mode,
            current_note: next_index
        }))
    }

    const onKeyDown = function(event: KeyboardEvent) {
        if (blocks_piano_keyboard(event.target, event.code)) return
        if (is_keyboard_layout && is_numpad_chord_key(event)) {
            return
        }
        if (props.hold.get() && held_notes.current.has(event.code)) {
            return
        }

        if (!props.hold.get()) {
            ClearButtons({keyboard: props.keyboard.get()})
        }
        const button = AnimateKeyButton({code: event.code, key: event.key, props: props})[0]

        if(button) {
            event.preventDefault()
            const notes = Keyboards.get(props.keyboard.get() || Object.values(Keyboards)[0]).notes
            const upper = (props.upper.get() || 0) + (event.altKey? 12 : 0)
            const note = notes[event.code] || notes[event.key]
            const frequency = parseInt(note) + upper
            if (Number.isFinite(frequency)) {
                const key_id = event.code || event.key
                const is_new_press = !pressed_game_notes.current.has(key_id)
                pressed_game_notes.current.set(key_id, frequency)
                if (is_new_press && !event.repeat) {
                    try_advance_game_step(pressed_game_notes.current.values())
                }
            }
            key_button_on_click(
                frequency,
                props.hold.get() ? event.code : undefined,
                event.key
            )
        }

    }


    const key_button_on_click = (
        noteNumber: number,
        held_key?: string,
        held_key_label = held_key
    ) => {
        const voices: Array<() => void> = []
        const release = audio_context.play(
            Note.get_frequency(noteNumber),
            props,
            held_key !== undefined
        )
        if (release) voices.push(release)
        chord_intervals.forEach(interval => {
            const chord_release = audio_context.play(
                Note.get_frequency(noteNumber + interval),
                props,
                held_key !== undefined
            )
            if (chord_release) voices.push(chord_release)
        })
        if (held_key && voices.length > 0) {
            held_notes.current.set(held_key, {
                voices,
                code: held_key,
                key: held_key_label || held_key
            })
        }
    }

    const release_held_note = (key: string) => {
        const held_note = held_notes.current.get(key)
        held_note?.voices.forEach(release => release())
        if (held_note) {
            const buttons = [
                ...Array.from(document.getElementsByClassName(`KeyButton${held_note.code}`)),
                ...Array.from(document.getElementsByClassName(`KeyButton${held_note.key}`))
            ]
            buttons.forEach(button => {
                button.classList.remove('KeyButtonActive', 'KeyButtonLastNote')
            })
        }
        held_notes.current.delete(key)
    }

    const release_all_held_notes = () => {
        Array.from(held_notes.current.keys()).forEach(release_held_note)
        pressed_game_notes.current.clear()
    }

    const playback_mode_name = props.play_mode.get()?.name
    const playback_mode_note = props.play_mode.get()?.current_note
    const playback_notes = props.play_notes?.get()
    useEffect(refresh, [
        refresh,
        playback_mode_name,
        playback_mode_note,
        playback_notes
    ])

    useEffect(() => {
        document.querySelector<HTMLButtonElement>('.Piano .KeyButton')?.focus({preventScroll: true})
    }, [selected_keyboard])

    useEffect(() => {
        const on_numpad_key_down = (event: KeyboardEvent) => {
            if (!is_keyboard_layout || !is_numpad_chord_key(event)) return
            if (blocks_piano_keyboard(event.target, event.code)) return
            event.preventDefault()
            if (event.repeat) return
            const interval = Number(event.code.slice(-1))
            set_chord_intervals(current => (
                current.includes(interval)
                    ? current.filter(value => value !== interval)
                    : [...current, interval].sort((a, b) => a - b)
            ))
        }

        document.addEventListener('keydown', on_numpad_key_down)
        return () => document.removeEventListener('keydown', on_numpad_key_down)
    }, [is_keyboard_layout])

    useEffect(() => {
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    })

    useEffect(() => {
        const on_key_up = (event: KeyboardEvent) => {
            const key = event.code || event.key
            pressed_game_notes.current.delete(key)
            release_held_note(key)
        }
        document.addEventListener('keyup', on_key_up)
        window.addEventListener('blur', release_all_held_notes)
        return () => {
            document.removeEventListener('keyup', on_key_up)
            window.removeEventListener('blur', release_all_held_notes)
            release_all_held_notes()
        }
    }, [])

    return (
        <div className='PianoWorkspace'>
            <Grid
                {...props}
                fill_vertically='true'
                align_columns='true'
                className='Piano'>
                {
                    Keyboards.get(props.keyboard.get() || Object.values(Keyboards)[0]).keys?.map(
                        (line, rowIndex) => line.map(
                            (key_button_props: KeyButtonProps, index) => {

                                const notes = Keyboards.get(props.keyboard.get() || Object.values(Keyboards)[0]).notes

                                const note = (
                                    parseInt(notes[`${key_button_props.children}` as keyof typeof notes]) ||
                                    parseInt(`${key_button_props.children}`)
                                ) || 0

                                const noteTone = note + (props.upper.get() || 0)

                                const on_children = () => {
                                    if(`${key_button_props.children}`) {
                                        return Note.get_character(noteTone)
                                    }
                                    return (
                                        `${key_button_props.children}`
                                    )
                                }

                                const html = key_button_props.first_span_props?.dangerouslySetInnerHTML?.__html

                                const on_class_name = () => {
                                    return `${key_button_props.className || ''}`
                                        .concat(` KeyButton${`${key_button_props.children}`}`)
                                        .concat(` ${note > 25? 'KeyButtonRightHand' : ''}`)
                                        .concat(` KeyButton_c${`${html}`.split('').map($0 => $0.charCodeAt(0)).join("_")}`)
                                }

                                return (
                                    <KeyButton
                                        first_span_props={
                                            {
                                                children: `${index}`
                                            }
                                        }
                                        {...key_button_props}
                                        id={`KeyButton_${index} ${key_button_props.children}`}
                                        data-note-pitch={noteTone}
                                        className={on_class_name()}
                                        children={on_children()}
                                        onClick={
                                            (event) => {
                                                if (props.hold.get() && event.detail > 0) return
                                                try_advance_game_step([noteTone])
                                                key_button_on_click(noteTone)
                                            }
                                        }
                                        onPointerDown={event => {
                                            if (!props.hold.get()) return
                                            event.preventDefault()
                                            const held_key = `pointer:${event.pointerId}:${rowIndex}:${index}`
                                            pressed_game_notes.current.set(held_key, noteTone)
                                            try_advance_game_step(pressed_game_notes.current.values())
                                            event.currentTarget.setPointerCapture(event.pointerId)
                                            key_button_on_click(noteTone, held_key)
                                        }}
                                        onPointerUp={event => {
                                            const held_key = `pointer:${event.pointerId}:${rowIndex}:${index}`
                                            pressed_game_notes.current.delete(held_key)
                                            release_held_note(held_key)
                                        }}
                                        onPointerCancel={event => {
                                            const held_key = `pointer:${event.pointerId}:${rowIndex}:${index}`
                                            pressed_game_notes.current.delete(held_key)
                                            release_held_note(held_key)
                                        }}/>
                                )
                            }
                        )
                    )
                }
            </Grid>
            {is_keyboard_layout && (
                <aside className='ChordPanel' aria-label='Chord intervals'>
                    <span className='ChordPanelTitle'>Chord intervals</span>
                    <div className='ChordPad'>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(interval => (
                            <button
                                type='button'
                                key={interval}
                                aria-pressed={chord_intervals.includes(interval)}
                                aria-label={`${interval} semitone${interval === 1 ? '' : 's'} above`}
                                className={chord_intervals.includes(interval) ? 'ChordPadActive' : ''}
                                onClick={() => set_chord_intervals(current => (
                                    current.includes(interval)
                                        ? current.filter(value => value !== interval)
                                        : [...current, interval].sort((a, b) => a - b)
                                ))}>
                                {interval}
                            </button>
                        ))}
                    </div>
                    <span className='ChordPanelHint'>Num Lock + Numpad</span>
                </aside>
            )}
        </div>
    )
}