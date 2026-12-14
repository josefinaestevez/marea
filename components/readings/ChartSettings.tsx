"use client";

import { useId, useState } from "react";
import { Dialog } from "@josefinaestevez/ui";
import { usePersonLanguage } from "@/components/ForSelf";
import { DEFAULT_SETTINGS, HOUSE_SYSTEM_IDS, NODE_TYPES } from "@/lib/natal/view";
import type { Translations } from "@/lib/translations";
import type { ChartSettings as Settings } from "@/types";
import { useChartSettings } from "./useChartSettings";

/** "Placidus houses · True node": the settings in use, on the forms and in the results bar. */
function summary(settings: Settings, t: Translations["chart"], nodes: boolean): string {
  const houses = t.settings.houses.replace("{system}", t.houseSystems[settings.houseSystem].label);
  return nodes ? `${houses} · ${t.settings.nodes[settings.nodeType]}` : houses;
}

function SettingsIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}

/**
 * The house system and node choices. Expert options: the defaults suit most readers, so they're shown as a
 * one-line summary that opens these (ChartSettingsLine on the forms, ChartSettingsButton on the results).
 * Every option is already in each chart response, so switching is instant.
 */
function ChartSettingsFields({
  settings,
  onChange,
  hasHouses,
  nodes,
  idPrefix,
}: {
  settings: Settings;
  onChange: (settings: Settings) => void;
  hasHouses: boolean;
  nodes: boolean;
  idPrefix: string;
}) {
  const {
    t: { chart: t },
  } = usePersonLanguage();
  const option =
    "flex min-h-11 cursor-pointer items-start gap-2 rounded-lg px-2 py-2.5 hover:bg-accent/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent";
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <fieldset disabled={!hasHouses} aria-describedby={hasHouses ? undefined : `${idPrefix}-house-system-hint`}>
        <legend className="mb-2 text-xs font-medium uppercase tracking-widest text-text-muted">
          {t.settings.houseSystem}
        </legend>
        {!hasHouses && (
          <p id={`${idPrefix}-house-system-hint`} className="mb-2 text-xs text-text-secondary">
            {t.settings.needsBirthTime}
          </p>
        )}
        {HOUSE_SYSTEM_IDS.map((id) => (
          // Only the unavailable options are dimmed; the hint above stays at full contrast.
          <label key={id} className={hasHouses ? option : `${option} cursor-not-allowed opacity-60`}>
            <input
              type="radio"
              name={`${idPrefix}-house-system`}
              value={id}
              checked={settings.houseSystem === id}
              onChange={() => onChange({ ...settings, houseSystem: id })}
              className="mt-1 accent-accent"
            />
            <span className="text-text/90">
              {t.houseSystems[id].label}
              {id === DEFAULT_SETTINGS.houseSystem && (
                <span className="text-xs text-text-muted"> {t.settings.defaultOption}</span>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      {nodes && (
        <fieldset>
          <legend className="mb-2 text-xs font-medium uppercase tracking-widest text-text-muted">
            {t.settings.node}
          </legend>
          {NODE_TYPES.map((id) => (
            <label key={id} className={option}>
              <input
                type="radio"
                name={`${idPrefix}-node-type`}
                value={id}
                checked={settings.nodeType === id}
                onChange={() => onChange({ ...settings, nodeType: id })}
                className="mt-1 accent-accent"
              />
              <span className="text-text/90">
                {t.nodeTypes[id].label}
                <span className="block text-xs text-text-muted">{t.nodeTypes[id].description}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

/**
 * On the forms, above the submit button: the settings the chart will use, in one line that opens to pick
 * others there. Seen before every chart, so nobody reads one in a system they didn't expect.
 */
export function ChartSettingsLine({ nodes = true, idPrefix = "form" }: { nodes?: boolean; idPrefix?: string }) {
  const {
    t: { chart: t },
  } = usePersonLanguage();
  const [settings, setSettings] = useChartSettings();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="border-t border-accent/10 pt-2">
      {/* The whole line opens and closes the choices, with an arrow, as a disclosure does. */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-sm text-left font-text text-sm text-text-secondary hover:text-text focus-ring"
      >
        <span className="flex min-w-0 items-center gap-2">
          <SettingsIcon />
          <span>
            <span className="sr-only">{t.settings.title}: </span>
            {summary(settings, t, nodes)}
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          className={`size-4 shrink-0 stroke-current transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      </button>
      <div id={panelId} hidden={!open} className="mt-2 space-y-4">
        <p className="text-xs leading-relaxed text-text-muted">
          {t.settings.hint} {t.settings.kept}
        </p>
        <ChartSettingsFields
          settings={settings}
          onChange={setSettings}
          // Chosen ahead of the chart: they apply as soon as there's a birth time.
          hasHouses
          nodes={nodes}
          idPrefix={idPrefix}
        />
      </div>
    </div>
  );
}

/** In the results bar: the settings in use, opening a dialog to change them. Changes show at once. */
export function ChartSettingsButton({
  hasHouses,
  nodes = true,
  idPrefix = "results",
}: {
  /** Whether the chart has houses (it needs a birth time); without them only the node can be chosen. */
  hasHouses: boolean;
  /** Offers the node type; off where the page shows no nodes (synastry). */
  nodes?: boolean;
  /** Keeps ids and radio names apart from the form's. */
  idPrefix?: string;
}) {
  const {
    t: { chart: t },
  } = usePersonLanguage();
  const [settings, setSettings] = useChartSettings();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="group inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm text-text-secondary underline-offset-4 hover:text-text focus-ring"
      >
        <span className="text-accent">
          <SettingsIcon />
        </span>
        <span className="group-hover:underline">
          <span className="sr-only">{t.settings.title}: </span>
          {summary(settings, t, nodes)}
        </span>
      </button>
      {open && (
        <Dialog
          open
          onOpenChange={setOpen}
          title={t.settings.title}
          description={t.settings.hint}
          closeLabel={t.settings.close}
          className="max-w-lg"
        >
          <ChartSettingsFields
            settings={settings}
            onChange={setSettings}
            hasHouses={hasHouses}
            nodes={nodes}
            idPrefix={idPrefix}
          />
          <p className="mt-4 text-xs text-text-muted">{t.settings.kept}</p>
        </Dialog>
      )}
    </>
  );
}
