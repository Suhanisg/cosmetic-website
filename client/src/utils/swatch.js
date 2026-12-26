export const swatch = (shade) =>
  shade.hex2
    ? `linear-gradient(90deg, ${shade.hex} 50%, ${shade.hex2} 50%)`
    : shade.hex || "#c8102e";