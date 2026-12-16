import { Calendar } from "@phosphor-icons/react/ssr";
import { ButtonLink } from "@/ui/button-link";
import { BUTTON_ICON_SIZE } from "@/ui/button-styles";

export const AVAILABILITY_PATH = "/bookings/availability";

/** C1's title row: "Bookings", its line of help, and the way into availability and pricing. */
export function BookingsHeader() {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
      <div className="flex min-w-0 flex-1 basis-[320px] flex-col gap-1.5">
        <h1 className="text-24 font-semibold text-ink">Bookings</h1>
        <p className="text-14 text-ink-muted">Manage 1:1 call requests from fans and brands, and your upcoming calls.</p>
      </div>
      <ButtonLink
        href={AVAILABILITY_PATH}
        variant="secondary"
        size="md"
        leadingIcon={<Calendar size={BUTTON_ICON_SIZE.md} className="text-ink" aria-hidden />}
      >
        Manage availability &amp; Pricing
      </ButtonLink>
    </header>
  );
}
