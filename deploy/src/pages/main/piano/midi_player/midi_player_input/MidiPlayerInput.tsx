import { 
  Div, 
  MinusButton, 
  PlusButton
} from "../../../../../components/Components"
import { SevenSegmentInput } from "../../../../../components/seven_segment_input/SevenSegmentInput"
import { PianoAudioContext } from "../../../../../utils/piano_audio_context/PianoAudioContext"
import { UseStateObject } from "../../../../../utils/Utils"

import './MidiPlayerInput.css'

type MidiPlayerInputProps = React.HTMLAttributes<HTMLDivElement> & {
  state: UseStateObject<number>
  step?: number
  onChange?: () => void
  keyboard?: UseStateObject<string>
  min?: number
  max?: number
}

export function MidiPlayerInput(props: MidiPlayerInputProps) {

  return (
    <Div className='MidiPlayerInputDiv'>
      {props.children}
      <SevenSegmentInput
        step={props.step}
        value={props.state.get() || 0}
        onChange={event => {
          if(props.onChange) props.onChange(event)
          props.state.set(parseFloat(event.target.value))
        }}
        type='number'
        min={props.min}
        max={props.max}
        />
    </Div>
  )
}