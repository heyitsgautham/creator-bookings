import { ArrowUpRight, Calendar, Handshake } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { ButtonLink } from "@/ui/button-link";
import { BUTTON_ICON_SIZE } from "@/ui/button-styles";
import { AVAILABILITY_PATH } from "../_board/bookings-header";

/**
 * C0: what a creator sees before they have set their hours. Saving availability is step one, and once it is
 * saved Bookings shows the requests and calls instead, so this page always reads "0 of 2 done".
 */
export function FirstTimeIntro() {
  return (
    <div className="flex flex-col gap-5 lg:mt-2 lg:ml-1.5">
      <header className="flex flex-col gap-1">
        <h1 className="text-28 leading-9 font-semibold text-ink">Bookings</h1>
        <p className="text-14 text-ink-muted">Get booked for 1:1 calls by fans and brands.</p>
      </header>

      <section
        aria-labelledby="intro-title"
        className="relative flex items-center gap-10 overflow-hidden rounded-3xl bg-ink px-6 py-10 sm:px-14 sm:py-[52px]"
      >
        <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-[18px]">
          <p className="text-12 font-semibold tracking-[2px] text-night-eyebrow">BOOKINGS · 1:1 CALLS</p>
          <h2 id="intro-title" className="text-[30px] leading-[38px] font-semibold text-white sm:text-[38px] sm:leading-[46px]">
            Get paid for your time, <br className="max-sm:hidden" />
            and let brands come to you
          </h2>
          <p className="max-w-[520px] text-16 leading-[25px] text-night-text">
            Fans book paid video or voice calls with you. Brands book calls to talk collabs. You set the hours and prices — and
            approve every request.
          </p>
          <div className="flex">
            <Link
              href={AVAILABILITY_PATH}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-[22px] text-15 font-semibold text-ink transition-[background-color,scale] duration-150 hover:bg-surface-mist active:scale-[0.98] motion-reduce:active:scale-100"
            >
              Set up bookings
              <ArrowUpRight size={16} aria-hidden />
            </Link>
          </div>
          <p className="text-13 text-night-muted">Takes about 3 minutes. Nothing goes live until you share your link.</p>
        </div>
        <RequestPreview />
      </section>

      <section aria-labelledby="get-started" className="overflow-hidden rounded-[20px] border border-line">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-line px-5 py-[18px] sm:px-7">
          <h2 id="get-started" className="text-12 leading-4 font-semibold tracking-[1.6px] text-ink-muted">
            GET STARTED · 2 STEPS + 2 s OPTIONAL
          </h2>
          <div className="ml-auto flex items-center gap-2.5">
            <span className="flex gap-1" aria-hidden>
              <span className="h-1 w-7 rounded-xs bg-line" />
              <span className="h-1 w-7 rounded-xs bg-line" />
            </span>
            <p className="text-12 leading-4 font-medium text-ink-muted">0 of 2 done</p>
          </div>
        </div>
        <ol className="grid md:grid-cols-2">
          <li className="flex flex-col gap-2.5 border-line px-5 pt-6 pb-7 max-md:border-b sm:px-7 md:border-r">
            <StepNumber>1</StepNumber>
            <h3 className="text-[17px] leading-[22.1px] font-semibold text-ink">Set your hours &amp; prices</h3>
            <p className="text-14 leading-[21px] text-ink-muted">
              Pick when people can book you and what each call costs — all on one page.
            </p>
            <div className="mt-3.5">
              <ButtonLink
                href={AVAILABILITY_PATH}
                variant="primary"
                size="sm"
                leadingIcon={<Calendar size={BUTTON_ICON_SIZE.sm} aria-hidden />}
              >
                Set hours &amp; prices
              </ButtonLink>
            </div>
          </li>
          <li className="flex flex-col gap-2.5 px-5 pt-6 pb-7 sm:px-7">
            <StepNumber>2</StepNumber>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[17px] leading-[22.1px] font-semibold text-ink">Let AI take brand calls</h3>
              <span className="inline-flex h-[22px] items-center rounded-full bg-surface-cool px-2.5 text-11 font-medium text-ink-soft">
                Optional
              </span>
            </div>
            <p className="text-14 leading-[21px] text-ink-muted">
              Your AI agent talks in your voice, finds out budget and timeline, and sends you a summary.
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}

function StepNumber({ children }: { children: string }) {
  return (
    <span aria-hidden className="grid size-[30px] place-items-center rounded-lg bg-surface-cool text-13 font-semibold text-ink-soft">
      {children}
    </span>
  );
}

/** The hero's illustration: rings and a tilted sample request, drawn as C0 places them. Purely decorative. */
function RequestPreview() {
  return (
    <div aria-hidden className="relative hidden h-[300px] w-[360px] shrink-0 select-none lg:block">
      <span className="absolute top-[-60px] left-5 size-[420px] rounded-full border-[1.5px] border-white/7" />
      <span className="absolute top-0 left-20 size-[300px] rounded-full border-[1.5px] border-white/9" />
      <span className="absolute top-[60px] left-[140px] size-[180px] rounded-full border-[1.5px] border-white/12" />
      <div className="absolute top-[70px] left-10 flex w-[260px] origin-top-left rotate-3 flex-col gap-2.5 rounded-card bg-white p-4 shadow-toast">
        <div className="flex h-8 items-center gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-cool text-[9px] leading-[11.7px] font-semibold text-ink-soft">
            P
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <span className="text-13 font-semibold text-ink">Priya Sharma</span>
            <span className="text-11 text-ink-muted">Video · 30 min · Thu 4:00 PM</span>
          </span>
          <span className="text-13 font-semibold text-ink">₹1,500</span>
        </div>
        <div className="flex items-start gap-1.5">
          <span className="grid h-[35px] w-28 place-items-center rounded-button border border-line text-13 font-semibold text-ink">
            Decline
          </span>
          <span className="grid h-[33px] w-[110px] place-items-center rounded-button bg-ink text-13 font-semibold text-white">Accept</span>
        </div>
      </div>
      <span className="absolute top-[210px] left-[150px] flex h-[26px] items-center gap-1.5 rounded-full bg-white px-2.5 text-11 font-semibold text-ink shadow-dialog">
        <Handshake size={12} />
        Nike wants a collab call
      </span>
    </div>
  );
}
