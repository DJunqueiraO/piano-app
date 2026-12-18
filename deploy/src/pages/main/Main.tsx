
import { Piano } from "./piano/Piano";
import './Main.css'
import { LocalStorage, useStateAsObject } from "../../utils/Utils";
import { Div } from "../../components/Components";
import { Tools } from "./piano/tools/Tools";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { Note, KeyboardProps, PlayMode } from "../../models/Models";
import { MidiPlayer } from "./piano/midi_player/MidiPlayer";
import { KeyboardParameters } from "../../keyboards/Keyboards";
import { play_modes } from "../../assets/Assets";
import { PianoAudioContext } from "../../utils/piano_audio_context/PianoAudioContext";
import { MidiNoteGuide } from "./piano/midi_note_guide/MidiNoteGuide";

type MainProps = {
    show_note_guide?: boolean
}

export const Main = memo(function Main({show_note_guide = false}: MainProps) {
    const active_target_pitches = useRef(new Set<number>())
    const active_next_pitches = useRef(new Set<number>())
    const clear_and_update_targets = useCallback((
        targets: Map<number, string>,
        next_pitches: Set<number> = new Set()
    ) => {
        const pitches = new Set([
            ...active_target_pitches.current,
            ...targets.keys(),
            ...active_next_pitches.current,
            ...next_pitches
        ])
        pitches.forEach(pitch => {
            document.querySelectorAll<HTMLButtonElement>(
                `.Piano [data-note-pitch="${pitch}"]`
            ).forEach(button => {
                const color = targets.get(pitch)
                button.classList.toggle('KeyButtonMidiTarget', Boolean(color))
                if (color) {
                    button.style.setProperty('--midi-target-color', color)
                } else {
                    button.style.removeProperty('--midi-target-color')
                }
                button.classList.toggle('KeyButtonMidiNext', next_pitches.has(pitch))
            })
        })
        active_target_pitches.current = new Set(targets.keys())
        active_next_pitches.current = next_pitches
    }, [])

    const local_storage_keyboard_parameters = useMemo(
        () => new LocalStorage('keyboard_parameters'),
        []
    )

    const get_keyboard_parameters: () => KeyboardParameters = () => {
        const keyboard_parameters = local_storage_keyboard_parameters.get()
        if(!keyboard_parameters) {
            const default_parameters = new KeyboardParameters()
            local_storage_keyboard_parameters.set(
                JSON.stringify(default_parameters)
            )
            return default_parameters
        }
        return JSON.parse(keyboard_parameters)
    }

    const keyboard_parameters = get_keyboard_parameters()

    const upper = useStateAsObject<number>(keyboard_parameters?.upper)
    const volume = useStateAsObject<number>(keyboard_parameters?.volume)
    const duration = useStateAsObject<number>(keyboard_parameters?.duration ?? 5)
    const sustain = useStateAsObject<boolean>(keyboard_parameters?.sustain ?? true)
    const hold = useStateAsObject<boolean>(keyboard_parameters?.hold ?? false)
    const instrument = useStateAsObject<number>(keyboard_parameters?.instrument)
    const play_notes = useStateAsObject<Note[]>(keyboard_parameters?.play_notes)
    const play_mode = useStateAsObject<PlayMode>(keyboard_parameters?.play_mode)
    const keyboard = useStateAsObject<string>(keyboard_parameters?.keyboard)
    const velocity = useStateAsObject<number>(keyboard_parameters?.velocity)
    const player_muted = useStateAsObject<boolean>(false)

    const note_props: KeyboardProps = useMemo(
        () => {
            return {
                play_notes: play_notes,
                upper: upper,
                volume: volume,
                duration: duration,
                sustain: sustain,
                hold: hold,
                instrument: instrument,
                play_mode: play_mode,
                keyboard: keyboard,
                velocity: velocity
            }
        }, 
        [
            play_notes, 
            upper, 
            volume, 
            duration, 
            sustain,
            hold,
            instrument, 
            play_mode, 
            keyboard, 
            velocity
        ]
    )
    const midi_notes = play_notes.get() || []

    const onKeyDown = (event: KeyboardEvent) => {
        const {key, code, ctrlKey, target, altKey} = event

        if(
            target instanceof HTMLInputElement ||
            target instanceof HTMLSelectElement ||
            target instanceof HTMLTextAreaElement
        ) {
            return
        }


        const play = () => {
            PianoAudioContext.resume_audio_contexts()
            let next_play_mode = (
                get_keyboard_parameters().play_mode.name === 'play'?
                'pause'
                :
                'play'
            )
            if(ctrlKey) {
                PianoAudioContext.set_current_note(0)
                next_play_mode = 'stop'
            }
            play_mode.set(
                new PlayMode(play_modes.find(mode => mode.name === (next_play_mode)))
            )
        }
        const back = () => {
            if(!ctrlKey) return
            PianoAudioContext.decrement_current_note()
            play_mode.set(new PlayMode(play_modes.find(mode => mode.name === 'back')))
        }
        const next = () => {
            if(!ctrlKey) return
            PianoAudioContext.increment_current_note(play_notes?.get() || [])
            play_mode.set(new PlayMode(play_modes.find(mode => mode.name === 'next')))
        }
        const tone = (by: number) => {
            const current_upper = get_keyboard_parameters().upper
            upper.set(current_upper + by)
        }
        if(code === 'PageUp') {
            event.preventDefault()
            tone(1 + (altKey ? 11 : 0))
            return
        }
        if(code === 'PageDown') {
            event.preventDefault()
            tone(-(1 + (altKey ? 11 : 0)))
            return
        }
        const controls = {
            ' ': play,
            'Space': play,
            'z': back,
            'ArrowLeft': back,
            'y': next,
            'ArrowRight': next
        }
        if(controls[key as keyof typeof controls]) {
            controls[key as keyof typeof controls]()
        } else if(controls[code as keyof typeof controls]) {
            controls[code as keyof typeof controls]()
        }
    }
    

    useEffect(() => {
        const on_visibility_change = () => {
            play_mode.set(new PlayMode({name: 'mute'}))
        }
        document.addEventListener('keydown', onKeyDown)
        document.addEventListener('visibilitychange', on_visibility_change)
        return () => {
            document.removeEventListener('keydown', onKeyDown)
            document.removeEventListener('visibilitychange', on_visibility_change)
        }
    })

    useEffect(
        () => {
            local_storage_keyboard_parameters.set(
                JSON.stringify(
                    new KeyboardParameters(note_props)
                )
            )
        },
        [note_props, local_storage_keyboard_parameters]
    )

    useEffect(() => {
        if (show_note_guide) return
        clear_and_update_targets(new Map())
    }, [show_note_guide, clear_and_update_targets])

    return (
        <Div 
            className="Main">
            <Tools {...note_props}/>
            {show_note_guide && (
                <MidiNoteGuide
                    notes={midi_notes}
                    play_mode={play_mode.get() || new PlayMode()}
                    speed={Math.max(velocity.get() || 1, 0.01)}
                    upper={upper.get() || 0}
                    on_targets_change={clear_and_update_targets}/>
            )}
            <Piano {...note_props}
                play_notes={play_notes}
                player_muted={player_muted}
                game_mode={show_note_guide}/>
            <MidiPlayer {...note_props}
                play_notes={play_notes}
                player_muted={player_muted}/>
        </Div>
    )
})