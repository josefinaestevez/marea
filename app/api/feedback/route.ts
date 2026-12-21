import { NextResponse, type NextRequest } from "next/server";
import { Resend } from "resend";
import { isSafeReplyTo, sendFeedbackEmail } from "@/lib/feedback-email";
import { createIpLimit } from "@/lib/shared-limit";
import { FEEDBACK_TRAP_FIELD } from "@/lib/feedback";
import { feedbackRequestSchema } from "@/lib/schemas";
import { feedbackSender } from "@/lib/supabase/feedback-sender";

// 5 per 10 minutes per IP; requests without an IP share one tighter bucket.
const ipLimit = createIpLimit("feedback", { windowMs: 10 * 60_000, limit: 5, unidentifiedLimit: 2 });

/**
 * Sends a reader's feedback by email. A signed-in reader is replied to at their account's address (#442); a guest
 * must give one, so every message can be answered (#443).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const limited = await ipLimit(request);
  if (limited) return limited;

  const body: unknown = await request.json().catch(() => undefined);
  const parsed = feedbackRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  // A bot filled the hidden trap field (#445): answer as if it worked, so it doesn't learn to skip the field.
  if (parsed.data[FEEDBACK_TRAP_FIELD]?.trim()) {
    // Logged, so a person caught by mistake (autofill) would show up in the logs.
    console.warn("Feedback dropped: the trap field was filled");
    return NextResponse.json({ ok: true });
  }

  const { sender, refreshed } = await feedbackSender(request);
  const kept = (response: NextResponse) => {
    for (const { name, value, options } of refreshed) response.cookies.set(name, value, options);
    return response;
  };
  const { type, message, email } = parsed.data;
  if (!sender && !email) return kept(NextResponse.json({ error: "Invalid request" }, { status: 400 }));

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.FEEDBACK_TO_EMAIL;
  if (!apiKey || !to) {
    return kept(NextResponse.json({ error: "Feedback not configured" }, { status: 503 }));
  }

  // A bare address: the display name is added when sending.
  const from = process.env.FEEDBACK_FROM_EMAIL?.trim() || undefined;
  if (from && !isSafeReplyTo(from)) {
    console.error("FEEDBACK_FROM_EMAIL must be a bare address, like feedback@example.com");
    return kept(NextResponse.json({ error: "Feedback not configured" }, { status: 503 }));
  }

  try {
    const feedback = sender ? { type, message, ...sender, signedIn: true } : { type, message, email };
    await sendFeedbackEmail(new Resend(apiKey).emails, to, feedback, from);
    return kept(NextResponse.json({ ok: true }));
  } catch (err) {
    console.error("Feedback email failed:", err);
    return kept(NextResponse.json({ error: "Could not send feedback" }, { status: 500 }));
  }
}
