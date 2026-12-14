import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/brand";
import { MOON_MARK_PATH, MOON_MARK_VIEWBOX } from "@/lib/brand-mark";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

// ImageResponse can't see the site's CSS variables; use the Marea palette (night, bone, ash) here.
export function shareImage(subtitle?: string) {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        backgroundColor: "#0a0a0b",
        color: "#eeeae2",
      }}
    >
      <svg width="208" height="208" viewBox={MOON_MARK_VIEWBOX}>
        <path d={MOON_MARK_PATH} fill="#eeeae2" />
      </svg>
      <div style={{ fontSize: 106, letterSpacing: 14, marginTop: 16 }}>{APP_NAME}</div>
      {subtitle && <div style={{ fontSize: 48, color: "#9a968f" }}>{subtitle}</div>}
    </div>,
    SHARE_IMAGE_SIZE
  );
}
