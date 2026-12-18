import { UseStateObject } from "../../utils/Utils"
import { Note, PlayMode } from "../Models"

export interface KeyboardProps {
  play_notes?: UseStateObject<Array<Note>>
  upper: UseStateObject<number>
  volume: UseStateObject<number>
  duration: UseStateObject<number>
  sustain: UseStateObject<boolean>
  hold: UseStateObject<boolean>
  instrument: UseStateObject<number>
  play_mode: UseStateObject<PlayMode>
  keyboard: UseStateObject<string>
  velocity: UseStateObject<number>
}