import { useId, type ReactNode } from "react";
import type { Language } from "./preferences";

const icons = {
  area: "M3 7h18M3 17h18M8 4v6m8 4v6",
  "asset-export": "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  "api-docs": "M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
};

export default function ToolPopover({
  tool,
  title,
  lang,
  children,
}: {
  tool: keyof typeof icons;
  title: string;
  lang: Language;
  children: ReactNode;
}) {
  const id = useId();
  if (!("showPopover" in HTMLElement.prototype)) {
    return (
      <details className={tool}>
        <summary>{title}</summary>
        {children}
      </details>
    );
  }
  return (
    <>
      <button
        className="tool-trigger"
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          aria-hidden="true"
        >
          <path d={icons[tool]} />
        </svg>
        {title}
      </button>
      <div
        className={"tool-panel " + tool}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={title}
        onToggle={(event) => {
          if (event.newState !== "open") return;
          const panel = event.currentTarget;
          panel.scrollTop = 0;
          panel
            .querySelector<HTMLElement>("input, a")
            ?.focus({ preventScroll: true });
        }}
      >
        <header>
          <h2>{title}</h2>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label={lang === "en" ? "Close" : "Funga"}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
        </header>
        {children}
      </div>
    </>
  );
}
