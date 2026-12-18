import { Input, InputProps } from '../input/Input'
import './SevenSegmentInput.css'

type SevenSegmentInputProps = InputProps

const digit_segments: Record<string, string[]> = {
  '0': ['top', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'bottom'],
  '1': ['top-right', 'bottom-right'],
  '2': ['top', 'top-right', 'middle', 'bottom-left', 'bottom'],
  '3': ['top', 'top-right', 'middle', 'bottom-right', 'bottom'],
  '4': ['top-left', 'top-right', 'middle', 'bottom-right'],
  '5': ['top', 'top-left', 'middle', 'bottom-right', 'bottom'],
  '6': ['top', 'top-left', 'middle', 'bottom-left', 'bottom-right', 'bottom'],
  '7': ['top', 'top-right', 'bottom-right'],
  '8': ['top', 'top-left', 'top-right', 'middle', 'bottom-left', 'bottom-right', 'bottom'],
  '9': ['top', 'top-left', 'top-right', 'middle', 'bottom-right', 'bottom']
}

const segment_shapes: Record<string, string> = {
  top: '4,1 16,1 19,4 16,7 4,7 1,4',
  'top-right': '16,4 19,6 19,14 16,16 14,14 14,6',
  'bottom-right': '16,18 19,20 19,28 16,30 14,28 14,20',
  bottom: '4,27 16,27 19,30 16,33 4,33 1,30',
  'bottom-left': '4,18 6,20 6,28 4,30 1,28 1,20',
  'top-left': '4,4 6,6 6,14 4,16 1,14 1,6',
  middle: '4,14 16,14 19,17 16,20 4,20 1,17'
}

const segment_order = [
  'top',
  'top-right',
  'bottom-right',
  'bottom',
  'bottom-left',
  'top-left',
  'middle'
]

export function SevenSegmentInput(props: SevenSegmentInputProps) {
  const value = props.state?.get() ?? props.value ?? ''

  return (
    <div className={`SevenSegmentInput ${props.disabled ? 'SevenSegmentInputDisabled' : ''}`}>
      <span className='SevenSegmentReadout' aria-hidden='true'>
        {String(value).split('').map((character, index) => {
          if (character === '.') {
            return <span className='SevenSegmentDecimal' key={index} />
          }

          return (
            <svg
              className='SevenSegmentDigit'
              key={index}
              viewBox='0 0 20 34'
              focusable='false'>
              {segment_order.map(segment => (
                <polygon
                  className={digit_segments[character]?.includes(segment) ? 'is-on' : ''}
                  key={segment}
                  points={segment_shapes[segment]}/>
              ))}
            </svg>
          )
        })}
      </span>
      <Input
        {...props}
        className={`SevenSegmentInputField ${props.className || ''}`}/>
    </div>
  )
}
