import TransitsView from "@/components/TransitsView";

/**
 * /transits, /chart and /solar-return share one TransitsView, kept mounted by this layout, so moving
 * between the pages keeps the entered details and results without storing them anywhere.
 */
export default function ReadingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TransitsView />
      {children}
    </>
  );
}
