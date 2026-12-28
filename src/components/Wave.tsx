/** One curve along the whole width. The colour comes from the class, in styles.css. */
const SHAPES = {
  far: 'M0 24Q270 -8 540 24T1080 24V49H0Z',
  near: 'M0 24Q270 56 540 24T1080 24V49H0Z',
  gentle: 'M0 24Q180 -8 360 24T720 24T1080 24V49H0Z',
}

interface Props {
  shape?: keyof typeof SHAPES
  className: string
}

/** The upper edge of a band of colour. It lies over the end of the band above it. */
export function Wave({ shape = 'gentle', className }: Props) {
  return (
    <svg className={`wave ${className}`} viewBox="0 0 1080 48" preserveAspectRatio="none" aria-hidden="true">
      <path d={SHAPES[shape]} />
    </svg>
  )
}

/** The two hills in front of the flags. The third one is the edge of what follows. */
export function Hills() {
  return (
    <div className="hills" aria-hidden="true">
      <Wave shape="far" className="hill-far" />
      <div className="hill-far-ground">
        <Wave shape="near" className="hill-near" />
      </div>
      <div className="hill-near-ground" />
    </div>
  )
}
