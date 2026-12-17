"use client";

import { Alert, Button } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";

/**
 * Saved data that didn't load, with a way to ask again. The button goes away while it loads, so
 * `onRetry` also moves focus somewhere that stays.
 */
export default function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useLanguage();
  return (
    <Alert
      appearance="inline"
      action={
        <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={onRetry}>
          {t.chart.retry}
        </Button>
      }
    >
      {message}
    </Alert>
  );
}
