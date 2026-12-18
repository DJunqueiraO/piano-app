import { useEffect, useState } from 'react'
import './App.css'
import { Main } from './pages/Pages'

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (
    localStorage.getItem('piano_theme') === 'light' ? 'light' : 'dark'
  ))
  const [showHelp, setShowHelp] = useState(false)
  const [game_mode, set_game_mode] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('piano_theme', theme)
  }, [theme])

  return (
    <div className="App">
      <header className="AppHeader">
        <div className="Brand">
          <span className="BrandMark" aria-hidden="true">♫</span>
          <div>
            <strong>Piano App</strong>
            <span>Explore, practice, play</span>
          </div>
        </div>
        <nav className="HeaderActions" aria-label="App options">
          <button
            type="button"
            aria-pressed={game_mode}
            onClick={() => set_game_mode(value => !value)}>
            Game
          </button>
          <button type="button" onClick={() => setShowHelp(true)}>Help</button>
          <button
            type="button"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? '☼ Light' : '☾ Dark'}
          </button>
        </nav>
      </header>
      <Main show_note_guide={game_mode}/>
      {showHelp && (
        <div className="DialogBackdrop" onClick={() => setShowHelp(false)}>
          <section
            className="HelpDialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            onClick={event => event.stopPropagation()}>
            <div className="DialogHeading">
              <div>
                <span className="Eyebrow">Quick guide</span>
                <h2 id="help-title">Play your way</h2>
              </div>
              <button type="button" aria-label="Close help" onClick={() => setShowHelp(false)}>×</button>
            </div>
            <div className="HelpContent">
              <p><strong>Keyboard:</strong> Choose a keyboard layout and play with the matching keys, or click a note on the grid.</p>
              <p><strong>Chord intervals:</strong> Turn Num Lock on and press Numpad 1–9 to toggle intervals. Turn it off to play the numpad keys as notes; these keys never change Tone.</p>
              <p><strong>Tone:</strong> Change the tone with the Tone control. Use <kbd>Page Up</kbd>/<kbd>Page Down</kbd> for semitones and add <kbd>Alt</kbd> for an octave.</p>
              <p><strong>Sustain:</strong> When on, notes use the editable Duration in seconds. When off, each instrument uses its own default note length.</p>
              <p><strong>Hold:</strong> When on, a note keeps playing while its computer key or grid button is held, and stops when released. Hold takes priority over Sustain.</p>
              <p><strong>MIDI:</strong> Load a MIDI file to see its notes on the selected instrument layout. Use the player controls to play, pause, seek, or step through notes.</p>
              <p><strong>Layouts:</strong> Keyboard layouts are driven by separate JSON maps. Guitar, DADGBE, and DGDGBD show the corresponding tunings.</p>
              <p><strong>Shortcuts:</strong> <kbd>Space</kbd> plays or pauses; <kbd>Ctrl</kbd> + <kbd>←</kbd>/<kbd>→</kbd> moves between notes.</p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
