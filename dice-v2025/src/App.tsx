import { useEffect, useRef, useState } from 'react'
import './App.css'
import DieSVG from './components/DieSVG'

function App() {
  const [firstDie, setFirstDie] = useState<number>(1)
  const [secondDie, setSecondDie] = useState<number>(1)
  const [isRolling, setIsRolling] = useState<boolean>(false)
  type DieColors = { faceColor: string; dotColor: string; strokeColor: string }
  const COLOR_PRESETS: Array<DieColors> = [
    { faceColor: '#fde047', dotColor: '#111827', strokeColor: '#111827' }, // yellow
    { faceColor: '#34d399', dotColor: '#0b1020', strokeColor: '#0b1020' }, // green
    { faceColor: '#60a5fa', dotColor: '#0b1020', strokeColor: '#0b1020' }, // blue
    { faceColor: '#f87171', dotColor: '#0b1020', strokeColor: '#0b1020' }, // red
    { faceColor: '#f472b6', dotColor: '#0b1020', strokeColor: '#0b1020' }, // pink
    { faceColor: '#a78bfa', dotColor: '#0b1020', strokeColor: '#0b1020' }, // purple
    { faceColor: '#fb923c', dotColor: '#111827', strokeColor: '#111827' }, // orange
    { faceColor: '#2dd4bf', dotColor: '#0b1020', strokeColor: '#0b1020' }, // teal
  ]

  function randomColors(): DieColors {
    return COLOR_PRESETS[Math.floor(Math.random() * COLOR_PRESETS.length)]
  }

  const [firstColors, setFirstColors] = useState<DieColors>(() => randomColors())
  const [secondColors, setSecondColors] = useState<DieColors>(() => randomColors())

  type HistoryItem = { a: number; b: number; colorsA: DieColors; colorsB: DieColors }
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [motionGranted, setMotionGranted] = useState<boolean>(false)

  const lastShakeAtRef = useRef<number>(0)

  function randomDie(): number {
    return Math.floor(Math.random() * 6) + 1
  }

  function playBeep() {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = 520
      gain.gain.value = 0.0
      osc.connect(gain)
      gain.connect(ctx.destination)
      const now = ctx.currentTime
      gain.gain.linearRampToValueAtTime(0.25, now + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
      osc.start(now)
      osc.stop(now + 0.26)
    } catch {
      // ignore audio errors
    }
  }

  async function vibrate() {
    try {
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics')
      await Haptics.impact({ style: ImpactStyle.Medium })
      return
    } catch {
      // fall through
    }
    try {
      if (navigator.vibrate) navigator.vibrate(40)
    } catch {
      // ignore
    }
  }

  function rollDice() {
    if (isRolling) return
    setIsRolling(true)

    // Quick animation by shuffling numbers for a short burst
    const start = Date.now()
    const durationMs = 800
    playBeep()
    vibrate()
    const interval = setInterval(() => {
      setFirstDie(randomDie())
      setSecondDie(randomDie())
      if (Date.now() - start > durationMs) {
        clearInterval(interval)
        const a = randomDie()
        const b = randomDie()
        setFirstDie(a)
        setSecondDie(b)
        const cA = randomColors()
        const cB = randomColors()
        setFirstColors(cA)
        setSecondColors(cB)
        setHistory((prev): HistoryItem[] => {
          const next: HistoryItem[] = [{ a, b, colorsA: cA, colorsB: cB }, ...prev]
          return next.length > 10 ? next.slice(0, 10) : next
        })
        setIsRolling(false)
      }
    }, 80)
  }

  async function requestMotionPermission() {
    try {
      const DeviceMotionEventAny = (window as any).DeviceMotionEvent
      if (DeviceMotionEventAny && typeof DeviceMotionEventAny.requestPermission === 'function') {
        const response = await DeviceMotionEventAny.requestPermission()
        setMotionGranted(response === 'granted')
        return
      }
    } catch {
      // ignore
    }
    // Other platforms typically do not require explicit permission
    setMotionGranted(true)
  }

  useEffect(() => {
    function onDeviceMotion(event: DeviceMotionEvent) {
      // Prefer accelerationIncludingGravity for broader support
      const accel = event.accelerationIncludingGravity
      if (!accel) return
      const ax = accel.x ?? 0
      const ay = accel.y ?? 0
      const az = accel.z ?? 0
      const magnitude = Math.sqrt(ax * ax + ay * ay + az * az)

      // Simple shake detection
      const threshold = 18 // tune as needed
      const now = Date.now()
      if (magnitude > threshold && now - lastShakeAtRef.current > 1000) {
        lastShakeAtRef.current = now
        rollDice()
      }
    }

    // Attach only after a gesture or if permission not needed
    if (motionGranted) {
      window.addEventListener('devicemotion', onDeviceMotion, { passive: true })
      return () => window.removeEventListener('devicemotion', onDeviceMotion as EventListener)
    }
  }, [motionGranted])

  return (
    <div className="app">
      <h1 className="title">Бросок костей</h1>

      <div className={`dice ${isRolling ? 'rolling' : ''}`} aria-live="polite" aria-atomic="true">
        <DieSVG
          className="die-svg"
          value={firstDie as 1|2|3|4|5|6}
          faceColor={firstColors.faceColor}
          dotColor={firstColors.dotColor}
          strokeColor={firstColors.strokeColor}
        />
        <DieSVG
          className="die-svg"
          value={secondDie as 1|2|3|4|5|6}
          faceColor={secondColors.faceColor}
          dotColor={secondColors.dotColor}
          strokeColor={secondColors.strokeColor}
        />
      </div>

      <div className="controls">
        <button className="primary" onClick={rollDice} disabled={isRolling}>
          {isRolling ? 'Бросаем…' : 'Бросить кости'}
        </button>
        {!motionGranted && (
          <button className="secondary" onClick={requestMotionPermission}>
            Включить датчик движения
          </button>
        )}
      </div>

      <div className="history">
        <div className="history-header">
          <span>История бросков</span>
          <button className="link" onClick={() => setHistory([])} disabled={!history.length}>Очистить</button>
        </div>
        <ul>
          {history.map((item, idx) => (
            <li key={idx}>
              <span className="small">#{history.length - idx}</span>
              <DieSVG
                className="die-svg small"
                value={item.a as 1|2|3|4|5|6}
                faceColor={item.colorsA.faceColor}
                dotColor={item.colorsA.dotColor}
                strokeColor={item.colorsA.strokeColor}
              />
              <DieSVG
                className="die-svg small"
                value={item.b as 1|2|3|4|5|6}
                faceColor={item.colorsB.faceColor}
                dotColor={item.colorsB.dotColor}
                strokeColor={item.colorsB.strokeColor}
              />
              <span className="sum">= {item.a + item.b}</span>
            </li>
          ))}
          {!history.length && <li className="empty">Бросков пока нет</li>}
        </ul>
      </div>
    </div>
  )
}

export default App
