import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InstantSearch } from "./instant-search";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

function setup(search: (q: string) => Promise<string[]>) {
  let refresh = () => {};
  const view = render(
    <InstantSearch<string>
      label="Search users"
      search={search}
      renderResults={(results, query, r) => {
        refresh = r;
        return (
          <ul aria-label={`Results for ${query}`}>
            {results.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        );
      }}
    />,
  );
  const type = (value: string) =>
    fireEvent.change(screen.getByRole("searchbox", { name: "Search users" }), {
      target: { value },
    });
  return { ...view, type, refresh: () => refresh() };
}

const flush = () => act(async () => {});

describe("InstantSearch", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("waits for 2 characters and shows a hint before that", async () => {
    const search = vi.fn().mockResolvedValue([]);
    const { type } = setup(search);

    type("a");
    expect(screen.getByText("Type at least 2 characters")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(search).not.toHaveBeenCalled();
  });

  it("searches once, after typing pauses, with no button", async () => {
    const search = vi.fn().mockResolvedValue(["bob", "bobby"]);
    const { type } = setup(search);
    expect(
      screen.queryByRole("button", { name: "Search" }),
    ).not.toBeInTheDocument();

    type("bo");
    act(() => vi.advanceTimersByTime(100));
    type("bob");
    act(() => vi.advanceTimersByTime(299));
    expect(search).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    await flush();
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith("bob");
    expect(
      screen.getByRole("list", { name: "Results for bob" }),
    ).toHaveTextContent("bobbobby");
  });

  it("ignores a slow answer for older text", async () => {
    const slow = deferred<string[]>();
    const fast = deferred<string[]>();
    const search = vi
      .fn()
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(fast.promise);
    const { type } = setup(search);

    type("bo");
    act(() => vi.advanceTimersByTime(300));
    type("car");
    act(() => vi.advanceTimersByTime(300));

    await act(async () => fast.resolve(["carol"]));
    await act(async () => slow.resolve(["bob"]));
    expect(
      screen.getByRole("list", { name: "Results for car" }),
    ).toHaveTextContent("carol");
    expect(screen.queryByText("bob")).not.toBeInTheDocument();
  });

  it("clears the box and results with the clear button", async () => {
    const search = vi.fn().mockResolvedValue(["bob"]);
    const { type } = setup(search);
    type("bob");
    act(() => vi.advanceTimersByTime(300));
    await flush();

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("starts empty when shown again", async () => {
    const search = vi.fn().mockResolvedValue(["bob"]);
    const { type, unmount } = setup(search);
    type("bob");
    act(() => vi.advanceTimersByTime(300));
    await flush();
    unmount();

    setup(search);
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("refresh runs the same search again", async () => {
    const search = vi
      .fn()
      .mockResolvedValueOnce(["bob"])
      .mockResolvedValueOnce(["bob (friend)"]);
    const { type, refresh } = setup(search);
    type("bob");
    act(() => vi.advanceTimersByTime(300));
    await flush();

    act(() => refresh());
    act(() => vi.advanceTimersByTime(300));
    await flush();
    expect(search).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("list")).toHaveTextContent("bob (friend)");
  });

  it("shows an error when the search fails", async () => {
    const { type } = setup(vi.fn().mockRejectedValue(new Error("down")));
    type("bob");
    act(() => vi.advanceTimersByTime(300));
    await flush();
    expect(
      screen.getByText("Search failed. Please try again."),
    ).toBeInTheDocument();
  });
});
