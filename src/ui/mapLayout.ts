/** Positionen der Episoden-Punkte auf der Weltkarte: leichte Schlangenlinie von links nach rechts. */
export function mapNodePositions(width: number, count: number): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => ({
    x: 60 + (i * (width - 120)) / (count - 1),
    y: 230 + Math.sin(i * 0.9) * 70,
  }));
}
