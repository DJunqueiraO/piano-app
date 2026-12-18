import { KeyButtonProps } from "../../components/Components"
import { Tuning } from "../../models/Models"
import { Keyboard } from "../Keyboards"
import './GuitarArm.css'

export class GuitarArm implements Keyboard {
  
  keys: KeyButtonProps[][]
  notes: Record<string, string>

  constructor(
    props: Tuning = {}
  ) {
    props = {...{1: 24, 2: 19, 3: 15, 4: 10, 5: 5, 6: 0}, ...props}
    const keys: number[][] = new Array(6).fill(null).map(
      (row, row_index) => new Array(25).fill(null).map(
        (_, column_index) => (column_index + 40 + Object.values(props)[row_index])
      )
    )
    this.keys = keys.map(
      (row, row_index) => row.map(
        (column, column_index) => this.on_map(column, column_index, row_index)
      )
    )
    this.notes = {}
  }

  on_map: (column: number, column_index: number, row_index: number) => KeyButtonProps = (
    (column, column_index, row_index) => {
  
      const on_class_name = () => {
        let class_name = 'GuitarArm'
        if(column_index === 0) {
          class_name += ' GuitarArmCapotasto'
        }
        const double_marker_columns = [12, 24]
        const single_marker_columns = [3, 5, 7, 9, 15, 17, 19, 21]
        const middle_strings = row_index === 2 || row_index === 3
        if(
          double_marker_columns.includes(column_index) ||
          (middle_strings && single_marker_columns.includes(column_index))
        ) {
          class_name += ' GuitarArmFletMarker'
        }
        return class_name
      }
  
      return {
        className: on_class_name(),
        children: `${column}`
      }
    }
  )
}