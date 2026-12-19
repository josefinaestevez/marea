import type { ReactNode } from "react";

/**
 * How a reading's form page's container changes on desktop, with its About beside the form: the full page width,
 * with the columns' own padding. Results keep `max-w-2xl`.
 */
export const FORM_PAGE_WIDTH = "lg:max-w-none lg:p-0";

/**
 * A reading's form page: its heading, the form, and what the reading is (#249). On phones they stack in that order. On
 * desktop the About is a column at the page's left edge, divided from the centred form by a thin line, so it's in view
 * without scrolling (#395). It stays after the form in the page's order, as on phones, so screen readers and the
 * keyboard reach the form first.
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
    <div className="lg:grid lg:grid-cols-[20rem_minmax(0,1fr)]">
      <div className="lg:col-start-2 lg:row-start-1 lg:mx-auto lg:w-full lg:max-w-2xl lg:px-4 lg:py-12">
        {heading}
        {children}
      </div>
      {about && (
        <div className="mt-12 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:border-r lg:border-accent/10 lg:py-12 lg:pl-6 lg:pr-8">
          <div className="lg:sticky lg:top-12">{about}</div>
        </div>
      )}
    </div>
  );
}
