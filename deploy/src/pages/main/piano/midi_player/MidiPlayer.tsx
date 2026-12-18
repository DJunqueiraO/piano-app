import { useState } from 'react'
import { Button, Div, DivProps, Input, Label, Span } from '../../../../components/Components'
import { Note, KeyboardProps, PlayMode } from '../../../../models/Models'
import { ClearButtons, download, midiToJson } from '../../../../utils/Utils'
import play_modes from '../../../../assets/play_modes.json'
import './MidiPlayer.css'
import { strings } from '../../../../assets/Assets'
import { MidiPlayerInput } from './midi_player_input/MidiPlayerInput'
import { PianoAudioContext } from '../../../../utils/piano_audio_context/PianoAudioContext'
import { PlayModeButton } from './play_mode_button/PlayModeButton'
import { CurrentNoteInput } from './current_note_input/CurrentNoteInput'
import { UseStateObject } from '../../../../utils/Utils'

type MidiPlayerProps = DivProps & KeyboardProps & {
  player_muted: UseStateObject<boolean>
}

export function MidiPlayer(props: MidiPlayerProps) {
  const [file_name, set_file_name] = useState('')
  const [file_error, set_file_error] = useState('')

  const on_file_change = async (event: React.ChangeEvent<HTMLInputElement>) => {
    PianoAudioContext.set_current_note(0)
    PianoAudioContext.cancel_animation_frame()
    const files = event.target.files
    if(files) {
        const file = files[0]
        if (file) {
          try {
            props.play_notes?.set(await midiToJson(file))
            set_file_name(file.name)
            set_file_error('')
          } catch {
            set_file_name('')
            set_file_error('Could not read this MIDI file.')
          }
        }
    }
  }

  const on_download_tab = () => {

    const play_notes = (
      props.play_notes
        ?.get()
        ?.reduce(
          (notes: Note[][], note: Note) => {
            const time_notes = (
              props.play_notes
                ?.get()
                ?.filter(note => note.type === 'noteOn')
                ?.filter($0 => $0.time === note.time)
            )
            if(!notes.some($0 => $0.some($1 => $1.time === note.time))) {
              notes.push(time_notes || [])
            }
            return notes
          },
          []
        )
        ?.map(notes => notes.map(note => Note.get_character(note.noteNumber)))
    )
    download(
      {
        name: 'tab.json',
        blobParts: [JSON.stringify(play_notes)], 
        options: { type: 'application/json' }
      }
    )
    download(
      {
        name: 'play_notes.json',
        blobParts: [JSON.stringify(props.play_notes?.get())], 
        options: { type: 'application/json' }
      }
    )
  }

  const play_mode_o_click = (mode: PlayMode) => {
    PianoAudioContext.resume_audio_contexts()
    let next_note = 0
    ClearButtons({keyboard: props.keyboard.get()})
    switch(mode.name) {
    case 'stop':
      PianoAudioContext.set_current_note(next_note)
      mode = {...mode, current_note: next_note}
      break
    case 'next':
      next_note = PianoAudioContext.increment_current_note(props?.play_notes?.get() || [])
      mode = {...mode, current_note: next_note}
      break
    case 'back':
      next_note = PianoAudioContext.decrement_current_note()
      mode = {...mode, current_note: next_note}
      break
    }
    props.play_mode.set(mode)
  }

  return (
    <Div 
      {...props}
      className='MidiPlayer'>
      <Input 
        id="InputFile"
        type="file"
        accept=".mid,.midi,audio/midi,audio/x-midi"
        aria-label="Load MIDI file"
        onChange={on_file_change}/>
      <Label 
        className='UploadButton'
        dangerouslySetInnerHTML={{__html: strings.en.upload}}
        htmlFor="InputFile"/>
      <div className='MidiTransport' role='group' aria-label='MIDI playback controls'>
        {
          play_modes.map((mode: PlayMode, index: number) => (
            <PlayModeButton
              dangerouslySetInnerHTML={{__html: mode.inner_html}}
              key={index}
              aria-label={mode.name}
              title={mode.name === 'mute' ? 'Mute MIDI player' : mode.name}
              selected={mode.name === 'mute'
                ? Boolean(props.player_muted.get())
                : (props.play_mode.get()?.name || '') === mode.name}
              aria-pressed={mode.name === 'mute'
                ? Boolean(props.player_muted.get())
                : undefined}
              onClick={() => mode.name === 'mute'
                ? props.player_muted.set(!props.player_muted.get())
                : play_mode_o_click(mode)}/>
          ))
        }
      </div>
      <div className='MidiTimeline'>
        <CurrentNoteInput
          {...props}
          aria-label='MIDI playback position'/>
        <div className='MidiStepReadout'>
          <span className='MidiStepLabel'>STEP</span>
          <CurrentNoteInput
            {...props}
            type='number'/>
        </div>
      </div>
      <MidiPlayerInput
        step={0.01}
        min={0.01}
        max={9}
        state={props.velocity}>
        <Span>×</Span>
      </MidiPlayerInput>
      <Button
        dangerouslySetInnerHTML={{__html: strings.en.download}}
        className='DownloadButton'
        onClick={on_download_tab}/>
      {(file_name || file_error) && (
        <div className='MidiFileInfo' aria-live='polite'>
          {file_name && <Span className='MidiFileName' title={file_name}>{file_name}</Span>}
          {file_error && <Span className='MidiFileError' role='alert'>{file_error}</Span>}
        </div>
      )}
  </Div>
  )
}