import { expect, test, vi } from "vite-plus/test";

import { sleep } from "../../src/async/sleep.ts";

test("sleep accepts custom min and max delays", async () => {
  vi.useFakeTimers();
  const random = vi.spyOn(Math, "random").mockReturnValue(0.5);

  try {
    let settled = false;
    const pending: Promise<void> = sleep(100, 200).then(() => {
      settled = true;
      return undefined;
    });

    await vi.advanceTimersByTimeAsync(149);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(settled).toBe(true);
  } finally {
    random.mockRestore();
    vi.useRealTimers();
  }
});

test("sleep waits for a random default delay between one and three seconds", async () => {
  vi.useFakeTimers();
  const random = vi.spyOn(Math, "random").mockReturnValue(0.5);

  try {
    let settled = false;
    const pending: Promise<void> = sleep().then(() => {
      settled = true;
      return undefined;
    });

    await vi.advanceTimersByTimeAsync(1999);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(settled).toBe(true);
  } finally {
    random.mockRestore();
    vi.useRealTimers();
  }
});
