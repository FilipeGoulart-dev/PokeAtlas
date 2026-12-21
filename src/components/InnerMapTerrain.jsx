export function terrainPath(rectangles) {
  return rectangles.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join(' ');
}

export function TerrainSymbols({ id }) {
  return (
    <>
      <g id={id + '-tree'}>
        <path d="M-2 2h4l1 10h-6z" fill="#765438" />
        <path
          d="M-11-1a6 6 0 0 1 2-10 8 8 0 0 1 15-2A7 7 0 0 1 11 0Q7 8 0 5Q-8 8-11-1Z"
          fill="#345943"
        />
        <path d="M-8-5q3-9 8-8q5 0 7 5q-9-3-15 3Z" fill="#689066" />
      </g>
      <pattern id={id + '-grass'} width="26" height="22" patternUnits="userSpaceOnUse">
        <rect width="26" height="22" fill="#9fb97a" />
        <path
          d="M12 15q-1-5-5-7m5 7v-9m0 9q2-5 6-7"
          fill="none"
          stroke="#527955"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </pattern>
    </>
  );
}
