type DieSVGProps = {
  value: 1 | 2 | 3 | 4 | 5 | 6
  className?: string
  faceColor?: string
  dotColor?: string
  strokeColor?: string
}

const pipPositions: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]],
}

export function DieSVG({ value, className, faceColor = '#ffffff', dotColor = '#111827', strokeColor = '#111827' }: DieSVGProps) {
  const dots = pipPositions[value]
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Кость ${value}`}
    >
      <rect x="5" y="5" width="90" height="90" rx="12" fill={faceColor} stroke={strokeColor} strokeWidth="6"/>
      {dots.map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="7.5" fill={dotColor} />
      ))}
    </svg>
  )
}

export default DieSVG


