import { afterEach, describe, expect, it, vi } from "vitest";
import { CATCH_MS, retryAfterCatch } from "./retry";

afterEach(() => vi.useRealTimers());

describe("retryAfterCatch", () => {
  it("plays the catch first, then clears it and retries once", () => {
    vi.useFakeTimers();
    const retry = vi.fn();
    const setCatching = vi.fn();
    retryAfterCatch(retry, setCatching, false);
    expect(setCatching).toHaveBeenLastCalledWith(true);
    expect(retry).not.toHaveBeenCalled();
    vi.advanceTimersByTime(CATCH_MS);
    expect(setCatching).toHaveBeenLastCalledWith(false);
    expect(retry).toHaveBeenCalledOnce();
  });

  it("retries at once when the visitor asked for less motion", () => {
    const retry = vi.fn();
    const setCatching = vi.fn();
    retryAfterCatch(retry, setCatching, true);
    expect(retry).toHaveBeenCalledOnce();
    expect(setCatching).not.toHaveBeenCalled();
  });
});
