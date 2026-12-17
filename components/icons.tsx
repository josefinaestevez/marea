import type { SVGProps } from "react";

/**
 * The app's line icons, drawn on a 24px grid with round caps, in the text colour (currentColor). Decorative: the
 * control that holds one carries its name. Kept here rather than in @josefinaestevez/ui until another app needs them.
 */
function Icon({ size = 20, children, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      {...props}
    >
      {children}
    </svg>
  );
}

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

/** Save: a floppy disk. */
export function SaveIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 3.5h11.5l4 4V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5z" />
      <path d="M7.5 3.5v5h8v-5" />
      <path d="M7 20.5V14h10v6.5" />
    </Icon>
  );
}

/** Change (the details): a pencil. */
export function EditIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z" />
      <path d="m14.5 7.5 2 2" />
    </Icon>
  );
}

/** Download: an arrow down into a tray. */
export function DownloadIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
    </Icon>
  );
}

/** Share: an arrow up out of a tray. */
export function ShareIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 15V3" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </Icon>
  );
}

/** The one chosen in a list: a check mark. */
export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m5 12 5 5 9-10" />
    </Icon>
  );
}

/** Someone new: a plus. */
export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

/** Transits: a planet on its orbit. */
export function TransitsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18" cy="6" r="2.25" fill="currentColor" />
    </Icon>
  );
}

/** A solar return: the Sun's glyph inside an arrow coming back round. */
export function SolarReturnIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" />
      <path d="M18.5 2.5V6.5h-4" />
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="12" cy="12" r=".75" fill="currentColor" />
    </Icon>
  );
}

/** A synastry: two overlapping charts. */
export function SynastryIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="12" r="6" />
      <circle cx="15" cy="12" r="6" />
    </Icon>
  );
}

/** A dropdown's chevron (16px grid); `open` turns it up. */
export function ChevronIcon({ open = false, className = "" }: { open?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={`size-3.5 shrink-0 stroke-current transition-transform ${open ? "rotate-180" : ""} ${className}`}
    >
      <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}
