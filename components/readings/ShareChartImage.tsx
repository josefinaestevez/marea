"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/components/LanguageProvider";
import { chartImageCopy, chartImageFileName } from "@/lib/chart-image-copy";
import type { BirthData, ChartSettings } from "@/types";

/** Touch as the main input: a phone, or a tablet without a trackpad attached. */
const TOUCH = "(pointer: coarse)";

/**
 * Whether to open the share sheet: where touch is the main input and the browser can share an image file. Desktop
 * Safari, Chrome and Edge can share files too, but there a person expects the file in their downloads (#280).
 */
function sharesImages(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  try {
    if (typeof window.matchMedia !== "function" || !window.matchMedia(TOUCH).matches) return false;
    return navigator.canShare({ files: [new File([""], "chart.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}
/** Read again when the main input changes, e.g. a keyboard with a trackpad attached to a tablet. */
function onInputChange(changed: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(TOUCH);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

/**
 * The birth chart as an image for a phone screen or a story (POST /api/chart/image), as an icon button in the results
 * bar. On a phone or tablet that can share files it opens the share sheet, which also saves to the photos; on a
 * computer, or without file sharing, it downloads the file. Its notes (making, failed, press again) go to
 * `noteTarget`, the bar's row below.
 */
export default function ShareChartImage({
  birthData,
  settings,
  name,
  noteTarget,
}: {
  birthData: BirthData;
  settings: ChartSettings;
  /** Whose chart it is, shown on the image; none for the reader's own details saved without a name. */
  name?: string;
  noteTarget: HTMLElement | null;
}) {
  const { language } = useLanguage();
  const copy = chartImageCopy[language];
  const shareable = useSyncExternalStore(onInputChange, sharesImages, () => false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<"failed" | "ready" | null>(null);
  // The last image made, so a second press (or a share the browser refused after the wait) needs no new request.
  const made = useRef<{ key: string; file: File } | null>(null);

  const body = JSON.stringify({ ...birthData, ...settings, name, language });

  async function imageFile(): Promise<File> {
    if (made.current?.key === body) return made.current.file;
    const response = await fetch("/api/chart/image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    if (!response.ok || response.headers.get("Content-Type") !== "image/png") throw new Error("No image");
    const file = new File([await response.blob()], chartImageFileName(copy.fileName, name), { type: "image/png" });
    made.current = { key: body, file };
    return file;
  }

  async function run() {
    const action = shareable ? "share" : "download";
    setBusy(true);
    setNote(null);
    const ready = made.current?.key === body;
    try {
      const file = await imageFile();
      if (action === "share") await navigator.share({ files: [file], title: copy.shareTitle(name) });
      else download(file);
    } catch (err) {
      const refused = err instanceof DOMException && err.name === "NotAllowedError";
      // Closing the share sheet isn't a failure. Some browsers (Safari) refuse a share sheet that opens after the
      // wait for the image; with the image made, the next press opens it at once.
      if (refused && !ready) setNote("ready");
      else if (!(err instanceof DOMException && err.name === "AbortError")) setNote("failed");
    } finally {
      setBusy(false);
    }
  }

  const label = shareable ? copy.share : copy.download;
  const message = busy ? copy.making : note === "ready" ? copy.ready : note === "failed" ? copy.failed : "";
  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={label}
        disabled={busy}
        aria-busy={busy}
        onClick={() => void run()}
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-accent hover:bg-accent/10 focus-ring disabled:cursor-wait disabled:opacity-60"
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={busy ? "animate-pulse" : undefined}
        >
          {shareable ? (
            // Share: an arrow up out of a tray.
            <>
              <path d="M12 15V3" />
              <path d="m7 8 5-5 5 5" />
              <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
            </>
          ) : (
            // Download: an arrow down into a tray.
            <>
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
            </>
          )}
        </svg>
      </button>
      {noteTarget &&
        createPortal(
          <p
            role={note === "failed" ? "alert" : "status"}
            className={`text-xs ${note === "failed" ? "text-danger" : "text-text-secondary"} empty:sr-only`}
          >
            {message}
          </p>,
          noteTarget
        )}
    </>
  );
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before the address is released.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
