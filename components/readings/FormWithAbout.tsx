import type { ReactNode } from "react";

/**
 * The page width a reading's form page needs on desktop, with its About beside the form; results keep `max-w-2xl`.
 */
export const FORM_PAGE_WIDTH = "lg:max-w-5xl";

/**
 * A reading's form page: its heading, the form, and what the reading is (#249). On phones they stack in that order; on
 * desktop the About sits in a column left of the form, so it's in view without scrolling (#395). It stays after the
 * form in the page's order, as on phones, so screen readers and the keyboard reach the form first.
 */
export default function FormWithAbout({
  heading,
  about,
  children,
}: {
  heading: ReactNode;
  about: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="lg:grid lg:grid-cols-[18rem_minmax(0,40rem)] lg:justify-center lg:gap-x-12">
      <div className="lg:col-span-2 lg:max-w-2xl">{heading}</div>
      <div className="lg:col-start-2 lg:row-start-2">{children}</div>
      <div className="mt-12 lg:col-start-1 lg:row-start-2 lg:mt-0">{about}</div>
    </div>
  );
}
