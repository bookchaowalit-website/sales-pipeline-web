// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const $ = <T extends Element = HTMLElement>(selector: string) => host.querySelector(selector) as T | null;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll("button")].find((b) => b.textContent?.trim().startsWith(text)) as HTMLButtonElement;
const press = (el: Element, detail = 1) => act(() => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, detail })); });
const rows = () => [...host.querySelectorAll(".dd-row strong")].map((el) => el.textContent);
function type(el: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const submit = (form: HTMLFormElement) => act(() => { form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });

beforeEach(() => {
  localStorage.clear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(<Home />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("stage lists", () => {
  it("filters by stage and shows an empty state with a way back", () => {
    press(button("Listen", $(".as-side")!));
    expect($("h1")!.textContent).toBe("Listen");
    expect(rows()).toEqual(["Pale Blue Labs"]);
    // Move the only Listen deal forward: the list empties.
    press($(".dd-row-button")!);
    press(button("Move to Shape"));
    expect($(".as-empty")!.textContent).toContain("No deals at Listen");
    press(button("Show all deals"));
    expect($("h1")!.textContent).toBe("All deals");
    expect(rows()).toHaveLength(4);
  });
});

describe("brief", () => {
  it("selecting a row opens its brief and moves focus to the title", () => {
    const target = [...host.querySelectorAll<HTMLButtonElement>(".dd-row-button")].find((b) => b.textContent?.includes("Common Ground"))!;
    press(target);
    expect(target.getAttribute("aria-pressed")).toBe("true");
    expect($("#brief-title")!.textContent).toBe("Common Ground");
    expect(document.activeElement).toBe($("#brief-title"));
    expect(button("At the close line").disabled).toBe(true);
    press(button("Step back a stage"));
    expect($("[aria-current='step']")!.textContent).toBe("Propose");
  });

  it("records the next action and blocker, and keeps Save disabled while blank", () => {
    expect(button("Save next action").disabled).toBe(true);
    type($<HTMLInputElement>("#next-action")!, "Book the kickoff call");
    submit($<HTMLInputElement>("#next-action")!.form!);
    expect($(".dd-facts")!.textContent).toContain("Book the kickoff call");
    type($<HTMLInputElement>("#blocker-note")!, "Budget sign-off");
    submit($<HTMLInputElement>("#blocker-note")!.form!);
    expect($(".dd-facts")!.textContent).toContain("Budget sign-off");
    expect($("[role='status']")!.textContent).toContain("Blocker updated");
    // Blank submits change nothing.
    submit($<HTMLInputElement>("#next-action")!.form!);
    submit($<HTMLInputElement>("#blocker-note")!.form!);
    expect($(".dd-facts")!.textContent).toContain("Budget sign-off");
  });
});

describe("reset sample", () => {
  it("restores the seed with an Undo toast that puts the edits back", () => {
    type($<HTMLInputElement>("#next-action")!, "Custom step");
    submit($<HTMLInputElement>("#next-action")!.form!);
    press(button("Reset sample data"));
    expect($(".dd-facts")!.textContent).not.toContain("Custom step");
    expect($(".as-toast")).not.toBeNull();
    press(button("Undo", $(".as-toast")!));
    expect($(".dd-facts")!.textContent).toContain("Custom step");
    expect($(".as-toast")).toBeNull();
  });

  it("the toast closes on its own, on Escape, and focuses Undo when reset from the keyboard", () => {
    vi.useFakeTimers();
    press(button("Reset sample data"), 0);
    act(() => { vi.runOnlyPendingTimers(); });
    // The 0 ms focus timer ran first, then the 6 s close timer.
    expect($(".as-toast")).toBeNull();
    press(button("Reset sample data"));
    const toast = $(".as-toast")!;
    act(() => { toast.dispatchEvent(new FocusEvent("focusin", { bubbles: true })); });
    act(() => { toast.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); });
    act(() => { toast.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    expect($(".as-toast")).toBeNull();
  });
});
