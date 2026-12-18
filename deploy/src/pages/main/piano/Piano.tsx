import { 
    AnimateKeyButton,
    ClearButtons,
    useStateAsObject
} from '../../../utils/Utils'
import { KeyButton, Grid, KeyButtonProps, GridProps } from '../../../components/Components'
import './Piano.css'
import { useEffect, useState } from 'react'
import { Note, KeyboardProps, PlayMode } from '../../../models/Models'
import { PianoAudioContext } from '../../../utils/piano_audio_context/PianoAudioContext'
import { Keyboards } from '../../../keyboards/Keyboards'
import { play_modes } from '../../../assets/Assets'

export type PianoProps = KeyboardProps & GridProps

const is_numpad_chord_key = (event: KeyboardEvent | React.KeyboardEvent) => (
    /^Numpad[1-9]$/.test(event.code) &&
    (event.getModifierState('NumLock') || /^[1-9]$/.test(event.key))
)

export function Piano(props: PianoProps) {

    const audio_context = useStateAsObject(new PianoAudioContext())
    const [chord_intervals, set_chord_intervals] = useState<number[]>([])
    const selected_keyboard = props.keyboard.get() || ''
    const is_keyboard_layout = selected_keyboard.startsWith('Keyboard')

    const refresh = () => {
        PianoAudioContext.cancel_animation_frame()
        if((props.play_mode.get()?.name || '') === 'play') {
            audio_context.get()?.auto_play(props)
        } 
        if(
            (props.play_mode.get()?.name || '') === 'pause' || 
            (props.play_mode.get()?.name || '') === 'next' || 
            (props.play_mode.get()?.name || '') === 'back'
        ) {
            audio_context.get()?.wait({props})
        }
        if((props.play_mode.get()?.name || '') === 'mute') {
            audio_context.get()?.wait(
                {
                    props: props,
                    muted: true
                }
            )
        }
    }

    const onKeyDown = function(event: React.KeyboardEvent<HTMLDivElement>) {
        event.preventDefault()
        if (is_keyboard_layout && is_numpad_chord_key(event)) {
            return
        }

        ClearButtons({keyboard: props.keyboard.get()})
        const button = AnimateKeyButton({code: event.code, key: event.key, props: props})[0]

        if(button) {
            const notes = Keyboards.get(props.keyboard.get() || Object.values(Keyboards)[0]).notes
            const upper = (props.upper.get() || 0) + (event.altKey? 12 : 0)
            const note = notes[event.code] || notes[event.key]
            const frequency = parseInt(note) + upper
            key_button_on_click(frequency)
        }

        if(
            (props.play_mode.get()?.name || '') === 'pause' ||
            (props.play_mode.get()?.name || '') === 'stop'
        ) {
            return
        }

        const current_tab_keys = audio_context.get()?.wait(
            {
                props: props,
                muted: true
            }
        )

        if (current_tab_keys?.some(
            current_tab_key => (
                current_tab_key === event.code || 
                current_tab_key === event.key
            )
        )) {
            PianoAudioContext.increment_current_note(props?.play_notes?.get())
            props.play_mode.set(
                {
                    ...props.play_mode.get() || new PlayMode(play_modes[0]), 
                    current_note: PianoAudioContext.get_current_note()
                }
            )
            ClearButtons({keyboard: props.keyboard.get()})
        }
    }


    const key_button_on_click = (noteNumber: number) => {
        audio_context.get()?.play(
            Note.get_frequency(noteNumber), 
            props
        )
        chord_intervals.forEach(interval => {
            audio_context.get()?.play(
                Note.get_frequency(noteNumber + interval),
                props
            )
        })
    }

    useEffect(refresh)

    useEffect(() => {
        document.querySelector<HTMLButtonElement>('.Piano .KeyButton')?.focus({preventScroll: true})
    }, [selected_keyboard])

    useEffect(() => {
        const on_numpad_key_down = (event: KeyboardEvent) => {
            if (!is_keyboard_layout || !is_numpad_chord_key(event)) return
            if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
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

    return (
        <div className='PianoWorkspace'>
            <Grid
                {...props}
                fill_vertically='true'
                align_columns='true'
                className='Piano'
                onKeyDown={onKeyDown}>
                {
                    Keyboards.get(props.keyboard.get() || Object.values(Keyboards)[0]).keys?.map(
                        line => line.map(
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
                                        className={on_class_name()}
                                        children={on_children()}
                                        onClick={
                                            () => {
                                                key_button_on_click(noteTone)
                                            }
                                        }/>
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