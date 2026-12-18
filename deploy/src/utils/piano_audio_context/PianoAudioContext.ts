import { Note, KeyboardProps } from '../../models/Models'
import { Keyboards } from '../../keyboards/Keyboards'
import { instruments } from '../../assets/Assets'
import { AnimateKeyButton, ClearButtons, LocalStorage } from '../../utils/Utils'

type SynthesizedInstrument = {
    name?: string
    value?: {
        real: number[]
        imag: number[]
    }
    synthesis?: {
        defaultDuration: number
        partials: number[]
        attack: number
        decay: number
        sustain: number
        release: number
        filter: number
    }
}

export type WaitProps = {
    props: KeyboardProps,
    muted?: boolean,
    active_class?: string,
}

export class PianoAudioContext {

    audio_context: AudioContext
    static animation_frame = 0
    static current_note = new LocalStorage('current_note')
    static current_note_listeners = new Set<(note: number) => void>()

    constructor() {
        this.audio_context = new window.AudioContext()
    }

    static get_current_note = () => {
        return parseInt(PianoAudioContext.current_note.get() || "0")
    }

    static increment_current_note = (play_notes?: Note[]) => {
        const current_note = PianoAudioContext.get_current_note()
        const next_note = current_note + (
            current_note < (
                play_notes?.filter(note => note.type === 'noteOn').length || 
                0
            ) - 1? 
            1 
            : 
            0
        )
        PianoAudioContext.set_current_note(
            current_note + (
                current_note < (
                    play_notes?.filter(note => note.type === 'noteOn').length || 
                    0
                ) - 1? 
                1 
                : 
                0
            )

        )
        return PianoAudioContext.get_current_note()
    }

    static decrement_current_note = () => {
        const current_note = PianoAudioContext.get_current_note()
        PianoAudioContext.set_current_note(current_note - (current_note > 0? 1 : 0))
        return PianoAudioContext.get_current_note()
    }

    static set_current_note = (next_note: number) => {
        const inputs: HTMLCollectionOf<any> = document.getElementsByClassName("CurrentNoteInput")
        for(let i = 0; i <= inputs.length; i++) {
            const input = inputs[i] as HTMLInputElement
            if(input) {
                input.value = (next_note || 0).toString()
            }
        }
        PianoAudioContext.current_note.set(next_note.toString())
        PianoAudioContext.current_note_listeners.forEach(listener => listener(next_note || 0))
        return PianoAudioContext.get_current_note()
    }

    static subscribe_current_note = (listener: (note: number) => void) => {
        PianoAudioContext.current_note_listeners.add(listener)
        return () => {
            PianoAudioContext.current_note_listeners.delete(listener)
        }
    }

    static cancel_animation_frame = () => {
        cancelAnimationFrame(PianoAudioContext.animation_frame)
    }

    wait = (
        {
            props,
            active_class,
            muted = false
        }: WaitProps
    ) => {
        const play_notes = (
            props.play_notes
                ?.get()
                ?.filter(note => note.type === 'noteOn')
        ) || []
        if (PianoAudioContext.get_current_note() >= play_notes.length) {return}
        const current_tab_note = play_notes[PianoAudioContext.get_current_note()] || null
        const current_tab_notes = (
            play_notes
                .reduce(
                    (notes: Note[], note: Note) => {
                        if(
                            note === current_tab_note || 
                            note?.time === current_tab_note?.time
                        ) {
                            notes.push(note)
                        }
                        return notes
                    },
                    []
                )
                .map(note => ({...note, noteNumber: note.noteNumber - (props.upper.get() || 0)}))
        )
        const keyboard_notes = Keyboards.get(props.keyboard.get()).notes
        let current_tab_keys = (
            Object.values(keyboard_notes).length === 0?
            current_tab_notes.map(note => note.noteNumber.toString())
            :
            Object.keys(keyboard_notes).reduce(
                ($0: string[], $1: string) => {
                    if(
                        current_tab_notes.some(
                            note => {
                                const keyboard_note_number = (
                                    keyboard_notes[$1 as keyof typeof keyboard_notes]
                                )
                                return keyboard_note_number === note.noteNumber.toString()
                            }
                        )
                    ) {
                        $0.push($1)
                    }
                    return $0
                },
                []
            )
        )
        current_tab_keys.forEach(
            current_tab_key => {
                current_tab_key && AnimateKeyButton(
                    {
                        code: current_tab_key, 
                        props: props,
                        active_class: active_class
                    }
                )
            }
        )
        if(!muted) {
            this.play(
                Note.get_frequency(current_tab_note?.noteNumber), 
                props,
                false
            )
        }

        return current_tab_keys
    }

    auto_play = (props: KeyboardProps) => {
        let startTime = performance.now()
        const play_notes = (
            (
                props.play_notes
                    ?.get()
                    ?.filter(note => note.type === 'noteOn')
                    .map(note => ({...note, time: note.time*(1/(props.velocity.get() || 1))}))
            ) || 
            []
        )
        const play_notes_sliced_down = (
            play_notes.slice(0, PianoAudioContext.get_current_note())
        )
        const play_notes_sliced_up = (
            play_notes.slice(PianoAudioContext.get_current_note())
        )
        const play_notes_in_time_sliced_up: Note[] = (
            play_notes_sliced_up.map(note => ({...note, time: note.time - play_notes_sliced_up[0].time}))
        )
        if(play_notes_in_time_sliced_up) {
            const playNextNote = (index: number) => {
                if (PianoAudioContext.get_current_note() >= play_notes.length) {return}
                PianoAudioContext.set_current_note(index + play_notes_sliced_down.length)
                const upper = props.upper?.get() || 0
                if(index >= play_notes_in_time_sliced_up.length) {return}
                const note = play_notes_in_time_sliced_up[index]
                const notes = (
                    play_notes_in_time_sliced_up
                        .reduce(
                            (notes: Note[], note: Note) => {
                                if(
                                    note === play_notes_in_time_sliced_up[index] ||
                                    note.time === play_notes_in_time_sliced_up[index].time
                                ) {
                                    notes.push(note)
                                }
                                return notes
                            },
                            []
                        )
                        .map(note => ({...note, noteNumber: note.noteNumber - upper}))
                )
                if(!note.noteNumber) {return}
                const keyboard_notes = Keyboards.get(props.keyboard.get()).notes
                const buttonCodes = (
                    Object.values(keyboard_notes).length === 0?
                    notes.map(note => note.noteNumber.toString())
                    :
                    Object.keys(keyboard_notes).reduce(
                        (keys: string[], key: string) => {
                            if(
                                notes.some(
                                    (note: Note) => {
                                        const keyboard_note = (
                                            keyboard_notes[key as keyof typeof keyboard_notes]
                                        )
                                        return (
                                            keyboard_note === note.noteNumber.toString()
                                        )
                                    }
                                )
                            ) {
                                keys.push(key)
                            }
                            return keys
                        },
                        []
                    )
                )
                ClearButtons({keyboard: props.keyboard.get()})
                buttonCodes.forEach(buttonCode => {
                    AnimateKeyButton({code: buttonCode, props: props})
                })
                const currentTime = performance.now()
                const elapsed = currentTime - startTime
                if (elapsed >= note.time) {
                    this.play(
                        Note.get_frequency(note.noteNumber), 
                        props,
                        false
                    )
                    PianoAudioContext.animation_frame = (
                        requestAnimationFrame(() => playNextNote(index + 1))
                    )
                } else {
                    PianoAudioContext.animation_frame = (
                        requestAnimationFrame(() => playNextNote(index))
                    )
                }
            }
            PianoAudioContext.animation_frame = (
                requestAnimationFrame(() => playNextNote(0))
            )
        }
    }

    play = (
        frequency: number, 
        props: KeyboardProps,
        hold = props.hold.get()
    ): (() => void) | undefined => {
        if (this.audio_context) {
            const instrumentObject = (
                instruments[props.instrument.get() ?? 0] || {}
            ) as SynthesizedInstrument
            const noteDuration = props.sustain.get()
                ? Math.max(props.duration.get() || 0, 0.05)
                : instrumentObject.synthesis?.defaultDuration ?? 0.4
            if (instrumentObject.synthesis) {
                return this.play_synthesized(
                    frequency,
                    props,
                    instrumentObject.synthesis,
                    noteDuration,
                    hold
                )
            }

            const oscillator = this.audio_context.createOscillator()
            if (oscillator) {
                if (!instrumentObject.value) {
                    oscillator.type = instrumentObject.name as OscillatorType
                } else {
                    const customWave = this.audio_context?.createPeriodicWave(
                        instrumentObject.value.real,
                        instrumentObject.value.imag
                    );
                    if (customWave) {
                        oscillator.setPeriodicWave(customWave);
                    }
                }
                oscillator.frequency.setValueAtTime(
                    frequency,
                    this.audio_context.currentTime
                )
                const gainNode = this.audio_context.createGain()
                const now = this.audio_context.currentTime
                const peak = Math.max((props.volume.get() || 0) / 100, 0.0001)
                gainNode.gain.setValueAtTime(peak, now)
                oscillator.connect(gainNode)
                gainNode.connect(this.audio_context.destination)
                oscillator.start(now)
                if (!hold) {
                    gainNode.gain.exponentialRampToValueAtTime(
                        0.0001,
                        now + noteDuration
                    )
                    oscillator.stop(now + noteDuration)
                    return
                }

                let released = false
                return () => {
                    if (released) return
                    released = true
                    const releaseTime = this.audio_context.currentTime
                    gainNode.gain.cancelAndHoldAtTime(releaseTime)
                    gainNode.gain.exponentialRampToValueAtTime(
                        0.0001,
                        releaseTime + 0.08
                    )
                    oscillator.stop(releaseTime + 0.09)
                }
            }
        }
    }

    play_synthesized = (
        frequency: number,
        props: KeyboardProps,
        instrument: NonNullable<SynthesizedInstrument['synthesis']>,
        noteDuration: number,
        hold: boolean
    ): (() => void) | undefined => {
        const context = this.audio_context
        const now = context.currentTime
        const duration = noteDuration
        const end = now + duration
        const peak = Math.max((props.volume.get() || 0) / 100, 0.0001)
        const attack = Math.min(instrument.attack, duration * 0.25)
        const release = Math.min(instrument.release, duration * 0.25)
        const decay = Math.min(instrument.decay, Math.max(duration - attack - release, 0) * 0.5)
        const attackEnd = now + Math.max(attack, 0.001)
        const decayEnd = attackEnd + Math.max(decay, 0.001)
        const releaseTime = Math.max(decayEnd, end - release)

        const filter = context.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(
            Math.min(instrument.filter, context.sampleRate / 2),
            now
        )

        const envelope = context.createGain()
        envelope.gain.setValueAtTime(0.0001, now)
        envelope.gain.linearRampToValueAtTime(peak, attackEnd)
        envelope.gain.exponentialRampToValueAtTime(
            Math.max(peak * instrument.sustain, 0.0001),
            decayEnd
        )
        const sustainLevel = Math.max(peak * instrument.sustain, 0.0001)
        if (hold) {
            envelope.gain.setValueAtTime(sustainLevel, decayEnd)
        } else {
            envelope.gain.setValueAtTime(sustainLevel, releaseTime)
            envelope.gain.exponentialRampToValueAtTime(0.0001, end)
        }

        filter.connect(envelope)
        envelope.connect(context.destination)

        const partials = instrument.partials
        const totalWeight = partials.reduce((sum, weight) => sum + Math.abs(weight), 0) || 1
        const oscillators: OscillatorNode[] = []
        partials.forEach((weight, index) => {
            const partialFrequency = frequency * (index + 1)
            if (weight === 0 || partialFrequency >= context.sampleRate / 2) return

            const oscillator = context.createOscillator()
            const partialGain = context.createGain()
            oscillator.type = 'sine'
            oscillator.frequency.setValueAtTime(partialFrequency, now)
            partialGain.gain.setValueAtTime(Math.abs(weight) / totalWeight, now)
            oscillator.connect(partialGain)
            partialGain.connect(filter)
            oscillator.start(now)
            if (!hold) {
                oscillator.stop(end + 0.01)
            } else {
                oscillators.push(oscillator)
            }
        })

        if (!hold) return
        let released = false
        return () => {
            if (released) return
            released = true
            const releaseTime = context.currentTime
            envelope.gain.cancelAndHoldAtTime(releaseTime)
            envelope.gain.exponentialRampToValueAtTime(
                0.0001,
                releaseTime + Math.max(instrument.release, 0.03)
            )
            oscillators.forEach(oscillator => {
                oscillator.stop(releaseTime + Math.max(instrument.release, 0.03) + 0.01)
            })
        }
    }
}
