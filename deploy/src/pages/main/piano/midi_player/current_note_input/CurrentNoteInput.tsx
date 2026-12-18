import { Input, InputProps } from '../../../../../components/Components'
import { SevenSegmentInput } from '../../../../../components/seven_segment_input/SevenSegmentInput'
import { PianoAudioContext } from '../../../../../utils/piano_audio_context/PianoAudioContext'
import { ClearButtons } from '../../../../../utils/Utils'
import { KeyboardProps, Note, PlayMode } from '../../../../../models/Models'
import { play_modes } from '../../../../../assets/Assets'
import { useEffect, useState } from 'react'

export type CurrentNoteInputProps = KeyboardProps & InputProps

export function CurrentNoteInput(props: CurrentNoteInputProps) {
  const [current_note, set_current_note] = useState(PianoAudioContext.get_current_note())
  const input_type = props.type || 'range'
  const input_props = {
    ...props,
    type: input_type,
    min: 0,
    max: props.play_notes?.get()?.filter((note: Note) => note.type === 'noteOn').length,
    value: current_note || 0,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const next_note = parseInt(event.target.value, 10)
      if (!Number.isFinite(next_note)) return
      PianoAudioContext.cancel_animation_frame()
      PianoAudioContext.set_current_note(next_note)
      ClearButtons({keyboard: props.keyboard.get()})
      props.play_mode.set({
        ...new PlayMode(play_modes.find(mode => mode.name === props.play_mode.get()?.name)),
        current_note: next_note
      })
    },
    className: `CurrentNoteInput ${props.className || ''}`
  }

  useEffect(
    () => PianoAudioContext.subscribe_current_note(set_current_note),
    []
  )

  if (input_type === 'number') {
    return (
      <SevenSegmentInput
        {...input_props}
        aria-label='Current MIDI step'/>
    )
  }

  return <Input {...input_props}/>
}