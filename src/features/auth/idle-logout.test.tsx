import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { INACTIVITY_LIMIT_MS } from "@/lib/session";

import { IdleLogout, TOUCH_INTERVAL_MS } from "./idle-logout";

vi.mock("./actions", () => ({ logOut: vi.fn(), touchSession: vi.fn() }));

const MINUTE = 60 * 1000;

describe("IdleLogout", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("logs out after 6 hours without activity", () => {
    const onExpire = vi.fn();
    render(<IdleLogout onExpire={onExpire} onTouch={vi.fn()} />);

    act(() => vi.advanceTimersByTime(INACTIVITY_LIMIT_MS - MINUTE));
    expect(onExpire).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(MINUTE));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("restarts the 6-hour clock on activity", () => {
    const onExpire = vi.fn();
    render(<IdleLogout onExpire={onExpire} onTouch={vi.fn()} />);

    act(() => vi.advanceTimersByTime(INACTIVITY_LIMIT_MS - MINUTE));
    fireEvent.pointerDown(window);
    act(() => vi.advanceTimersByTime(INACTIVITY_LIMIT_MS - MINUTE));
    expect(onExpire).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(MINUTE));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("renews the session at most once per interval while active", () => {
    const onTouch = vi.fn();
    render(<IdleLogout onExpire={vi.fn()} onTouch={onTouch} />);

    fireEvent.keyDown(window);
    expect(onTouch).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(TOUCH_INTERVAL_MS));
    fireEvent.keyDown(window);
    fireEvent.keyDown(window);
    expect(onTouch).toHaveBeenCalledTimes(1);
  });

  it("logs out when activity arrives after the limit, e.g. after the device slept", () => {
    const onExpire = vi.fn();
    render(<IdleLogout onExpire={onExpire} onTouch={vi.fn()} />);

    // Move the clock without running timers, like a sleeping laptop.
    vi.setSystemTime(Date.now() + INACTIVITY_LIMIT_MS + MINUTE);
    fireEvent.pointerDown(window);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});
