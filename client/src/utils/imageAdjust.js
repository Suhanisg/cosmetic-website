export const adjustFor = (list, src) => {
  const a = (list || []).find((i) => i.src === src);
  if (!a) return {};
  return {
    fit: a.fit === "contain" ? "contain" : "cover",
    pos: { x: a.x, y: a.y },
  };
};