import { NextResponse } from "next/server";
import * as z from "@/lib/zod";
import { calculationLimit, chartImageLimit } from "@/lib/calculation-limit";
import { chartImage } from "@/lib/chart-image";
import { chartImageText } from "@/lib/chart-image-copy";
import { requestLanguage } from "@/lib/language";
import { computeNatalChart } from "@/lib/natal/chart";
import { chartView, parseChartSettings } from "@/lib/natal/view";
import { siteUrl } from "@/lib/site-url";
import { validateTransitRequest, validationErrorBody } from "@/lib/validation";

/** The optional name on the image: the one typed or saved, which the profiles cap at 80 characters too. */
const nameSchema = z.optional(z.string().check(z.maxLength(80)));

/**
 * POST /api/chart/image: the birth chart as a shareable PNG (lib/chart-image.tsx), for the same birth details as
 * /api/chart plus the chart settings shown, the language and an optional name. Nothing is stored.
 */
export async function POST(request: Request) {
  const limited = (await calculationLimit(request)) ?? (await chartImageLimit(request));
  if (limited) return limited;

  const body: unknown = await request.json().catch(() => undefined);
  const validation = validateTransitRequest(body);
  if (!validation.ok) return NextResponse.json(validationErrorBody(validation), { status: 400 });

  const { name, ...rest } = body as Record<string, unknown>;
  const language = requestLanguage(body);
  const settings = parseChartSettings(rest);
  const parsedName = nameSchema.safeParse(name ?? undefined);
  if (!language || !settings || !parsedName.success) {
    return NextResponse.json({ error: "Invalid language, chart settings or name." }, { status: 400 });
  }

  try {
    const chart = chartView(computeNatalChart(validation.data), settings);
    const text = chartImageText(chart, validation.data, language, parsedName.data);
    // Read in full here, so a failed drawing is a 500 rather than a broken stream.
    const png = await (await chartImage(chart, text, new URL(siteUrl()).host)).arrayBuffer();
    // Personal details: never kept by a shared cache.
    return new Response(png, { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("[/api/chart/image] Image failed:", err);
    return NextResponse.json({ error: "Failed to make the image. Please try again." }, { status: 500 });
  }
}
