"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import { chartImageCopy } from "@/lib/chart-image-copy";
import type { BirthData, ChartSettings } from "@/types";

/** Whether the device can share an image file (phones, mostly); read once, after hydration. */
function canShareFiles(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [new File([""], "chart.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}
const noSubscription = () => () => {};

/**
 * Share or download the birth chart as an image for a phone screen or a story (POST /api/chart/image). Where the
 * device can share files, Share opens its share sheet and Download saves the file; elsewhere there is only Download.
 */
export default function ShareChartImage({
  birthData,
  settings,
  name,
}: {
  birthData: BirthData;
  settings: ChartSettings;
  /** Whose chart it is, shown on the image; none for the reader's own details saved without a name. */
  name?: string;
}) {
  const { language } = useLanguage();
  const copy = chartImageCopy[language];
  const shareable = useSyncExternalStore(noSubscription, canShareFiles, () => false);
  const [busy, setBusy] = useState<"share" | "download" | null>(null);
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
    const file = new File([await response.blob()], `${copy.fileName}.png`, { type: "image/png" });
    made.current = { key: body, file };
    return file;
  }

  async function run(action: "share" | "download") {
    setBusy(action);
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
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-2" aria-busy={busy !== null}>
        {shareable && (
          <Button
            variant="ghost"
            shape="pill"
            size="sm"
            className="min-h-11"
            disabled={busy !== null}
            isLoading={busy === "share"}
            onClick={() => void run("share")}
          >
            {copy.share}
          </Button>
        )}
        <Button
          variant="ghost"
          shape="pill"
          size="sm"
          className="min-h-11"
          disabled={busy !== null}
          isLoading={busy === "download"}
          onClick={() => void run("download")}
        >
          {copy.download}
        </Button>
      </div>
      <p className="font-text text-xs text-text-muted" role="status">
        {busy ? copy.making : note === "ready" ? copy.ready : ""}
      </p>
      {note === "failed" && (
        <p className="font-text text-xs text-danger" role="alert">
          {copy.failed}
        </p>
      )}
    </div>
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
