import styles from './LiveElectrical.module.css'

type Props = {
  voltage?: number
  current?: number
  powerW?: number
}

export function LiveElectrical({ voltage, current, powerW }: Props) {
  if (voltage == null && current == null && powerW == null) return null

  return (
    <p className={styles.live} dir="ltr">
      {voltage != null ? <span>{Math.round(voltage)}V</span> : null}
      {current != null ? <span>{current.toFixed(2)}A</span> : null}
      {powerW != null ? <span>{Math.round(powerW)}W</span> : null}
    </p>
  )
}
