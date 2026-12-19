"use client";

import { ErrorState } from "@josefinaestevez/ui";
import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const { copy, href } = useLanguage();

  return (
    <main className="flex w-full flex-1 flex-col justify-center">
      <ErrorState
        title={copy.errorTitle}
        message={copy.pageError}
        retryLabel={copy.retryPage}
        onRetry={retry}
        homeHref={href("/")}
        homeLabel={copy.backHome}
        linkComponent={Link}
        className="max-w-lg px-4 py-12"
      />
    </main>
  );
}
