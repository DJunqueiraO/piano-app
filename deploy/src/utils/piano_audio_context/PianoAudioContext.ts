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
    static audio_contexts = new Set<AudioContext>()
    static pending_resumes = new WeakMap<AudioContext, Promise<void>>()
    static animation_frame = 0
    static current_note = new LocalStorage('current_note')
    static current_note_listeners = new Set<(note: number) => void>()

    constructor() {
        this.audio_context = new window.AudioContext()
        PianoAudioContext.audio_contexts.add(this.audio_context)
    }

    static resume_audio_contexts = () => {
        PianoAudioContext.audio_contexts.forEach(context => {
            PianoAudioContext.resume_audio_context(context)
        })
    }

    static resume_audio_context = (context: AudioContext) => {
        if (context.state !== 'suspended' || PianoAudioContext.pending_resumes.has(context)) {
            return
        }
        const resume = context.resume()
            .catch(error => {
                console.error('Could not resume the audio context.', error)
            })
            .finally(() => PianoAudioContext.pending_resumes.delete(context))
        PianoAudioContext.pending_resumes.set(context, resume)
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

    auto_play = (
        props: KeyboardProps,
        get_latest_props: () => KeyboardProps = () => props,
        is_muted: () => boolean = () => false
    ) => {
        const play_notes = props.play_notes?.get()?.filter(note => note.type === 'noteOn') || []
        let index = Math.min(PianoAudioContext.get_current_note(), play_notes.length)
        const base_time = play_notes[index]?.time || 0
        let elapsed_midi_time = 0
        let previous_wall_time = performance.now()

        const play_next_notes = () => {
            const now = performance.now()
            const current_props = get_latest_props()
            const speed = Math.max(current_props.velocity.get() || 1, 0.01)
            elapsed_midi_time += Math.max(0, now - previous_wall_time) * speed
            previous_wall_time = now

            while (
                index < play_notes.length &&
                play_notes[index].time - base_time <= elapsed_midi_time
            ) {
                const group_time = play_notes[index].time
                const group_start = index
                PianoAudioContext.set_current_note(group_start)
                ClearButtons({
                    keyboard: current_props.keyboard.get(),
                    active_class: 'KeyButtonMidiActive'
                })

                const upper = current_props.upper.get() || 0
                const keyboard_notes = Keyboards.get(current_props.keyboard.get()).notes
                const mapped_keys = Object.keys(keyboard_notes).map(key => ({
                    key,
                    pitch: parseInt(
                        keyboard_notes[key as keyof typeof keyboard_notes],
                        10
                    )
                }))

                while (index < play_notes.length && play_notes[index].time === group_time) {
                    const note = play_notes[index]
                    const grid_pitch = note.noteNumber - upper
                    const button_codes = mapped_keys.length > 0
                        ? mapped_keys
                            .filter(mapped_key => mapped_key.pitch === grid_pitch)
                            .map(mapped_key => mapped_key.key)
                        : [grid_pitch.toString()]

                    button_codes.forEach(code => {
                        AnimateKeyButton({
                            code,
                            props: current_props,
                            active_class: 'KeyButtonMidiActive',
                            delay_class: 'KeyButtonMidiDelay'
                        })
                    })
                    if (!is_muted()) {
                        this.play(Note.get_frequency(note.noteNumber), current_props, false)
                    }
                    index += 1
                }
            }

            if (index < play_notes.length) {
                PianoAudioContext.animation_frame = requestAnimationFrame(play_next_notes)
            } else {
                PianoAudioContext.set_current_note(play_notes.length)
                PianoAudioContext.animation_frame = 0
            }
        }

        if (index < play_notes.length) {
            PianoAudioContext.animation_frame = requestAnimationFrame(play_next_notes)
        }
    }

    play = (
        frequency: number, 
        props: KeyboardProps,
        hold = props.hold.get()
    ): (() => void) | undefined => {
        if (this.audio_context) {
            PianoAudioContext.resume_audio_context(this.audio_context)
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
