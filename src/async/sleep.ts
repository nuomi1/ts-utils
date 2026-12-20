const DEFAULT_MIN_MS = 1000;
const DEFAULT_MAX_MS = 3000;

/** Pause for a random delay between `min` and `max` milliseconds. */
export async function sleep(
  min: number = DEFAULT_MIN_MS,
  max: number = DEFAULT_MAX_MS,
): Promise<void> {
  const delay = min + Math.floor(Math.random() * (max - min));

  await new Promise<void>((resolve) => {
    setTimeout(resolve, delay);
  });
}
