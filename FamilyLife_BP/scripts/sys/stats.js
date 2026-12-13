export const stats = { thinks: 0, ms: 0, steps: 0, stepMax: 0, swapped: 0, swapFailed: 0, queued: 0 };

export function recordStep(ms, thinks) {
  stats.steps++;
  stats.thinks += thinks;
  stats.ms += ms;
  if (ms > stats.stepMax) stats.stepMax = ms;
}

export function summary(familyCount, queueLength) {
  const avg = stats.steps > 0 ? (stats.ms / stats.steps).toFixed(2) : "0";
  return [
    `§eFamily Life stats`,
    `Family members loaded: ${familyCount}`,
    `Thoughts so far: ${stats.thinks} over ${stats.steps} steps`,
    `Average step: ${avg} ms (slowest ${stats.stepMax} ms)`,
    `Villagers swapped: ${stats.swapped} (failed: ${stats.swapFailed}, waiting: ${queueLength})`,
  ];
}
