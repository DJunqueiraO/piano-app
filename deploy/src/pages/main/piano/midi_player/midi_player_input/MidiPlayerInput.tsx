import { 
  Div
} from "../../../../../components/Components"
import { SevenSegmentInput } from "../../../../../components/seven_segment_input/SevenSegmentInput"
import { UseStateObject } from "../../../../../utils/Utils"
import { useEffect, useRef, useState } from "react"

import './MidiPlayerInput.css'

type MidiPlayerInputProps = React.HTMLAttributes<HTMLDivElement> & {
  state: UseStateObject<number>
  step?: number
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
  keyboard?: UseStateObject<string>
  min?: number
  max?: number
}

export function MidiPlayerInput(props: MidiPlayerInputProps) {
  const min = props.min ?? 0.01
  const max = props.max ?? 9
  const value = props.state.get() ?? 1
  const [draft, set_draft] = useState(String(value))
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) {
      set_draft(String(value))
    }
  }, [value])

  const commit_value = () => {
    const parsed = Number.parseFloat(draft)
    const next = Number.isFinite(parsed)
      ? Math.min(max, Math.max(min, parsed))
      : value
    props.state.set(next)
    set_draft(String(next))
    focused.current = false
  }

  return (
    <Div className='MidiPlayerInputDiv'>
      {props.children}
      <SevenSegmentInput
        step={props.step ?? 0.1}
        value={draft}
        onChange={event => {
          props.onChange?.(event)
          set_draft(event.target.value)
        }}
        onFocus={() => {
          focused.current = true
          set_draft(String(props.state.get() ?? 1))
        }}
        onBlur={commit_value}
        type='number'
        min={min}
        max={max}
        />
    </Div>
  )
}