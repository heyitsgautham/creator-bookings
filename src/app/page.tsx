import Link from "next/link";

/*
 * The lo-fi dummy landing page (landing-page-lo-fi-dummy). Its copy and greys are placeholders the Figma
 * draws on purpose. "Sign In", "Join as a Creator" and "Get Started" all open the sign-in card.
 */

const NAV_ITEMS = ["Nav 1", "Nav 2", "Nav 3", "Nav 4"];

const linkFocus = "rounded-sm focus-visible:outline-offset-4";

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-white font-inter">
      <header className="flex h-[65px] items-center justify-between gap-4 bg-surface-stat px-4 sm:px-6">
        <div aria-hidden className="h-6 w-[110px] shrink-0 bg-lofi-logo" />
        <nav aria-label="Main" className="hidden bg-white lg:block">
          <ul className="flex gap-8 text-14 leading-[16.9px] text-lofi-muted">
            {NAV_ITEMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-end gap-4 sm:gap-6 lg:w-[467px]">
          <Link
            href="/sign-in"
            className={`${linkFocus} text-14 leading-[16.9px] text-lofi-ink underline-offset-4 hover:underline`}
          >
            Sign In
          </Link>
          <Link
            href="/sign-in"
            className={`${linkFocus} h-[33px] whitespace-nowrap rounded-sm bg-lofi-dark px-4 py-2 text-14 leading-[16.9px] text-white transition-colors duration-150 hover:bg-lofi-button`}
          >
            Join as a Creator
          </Link>
        </div>
      </header>

      <main className="flex flex-col items-center gap-5 bg-lofi-paper lg:min-h-[1331px] px-4 py-16 sm:px-6 sm:py-24">
        <p className="text-center text-12 leading-[14.5px] tracking-[1.2px] text-lofi-hint">PLACEHOLDER EYEBROW TEXT</p>
        <h1 className="max-w-[760px] text-center text-[34px] leading-[1.21] font-bold text-lofi-heading sm:text-[48px] sm:leading-[58px]">
          Lo-Fi Dummy Headline Goes Here
        </h1>
        <p className="max-w-[560px] text-center text-[18px] leading-[22px] text-lofi-muted">
          Placeholder supporting copy for the dummy landing page. This text stands in for real messaging until content
          is finalized.
        </p>
        <div className="flex gap-3 bg-white">
          <Link
            href="/sign-in"
            className={`${linkFocus} h-[41px] rounded-sm bg-lofi-button px-6 py-3 text-14 leading-[16.9px] text-white transition-colors duration-150 hover:bg-lofi-heading`}
          >
            Get Started
          </Link>
          <a
            href="#preview"
            className={`${linkFocus} h-[43px] rounded-sm border border-lofi-rule px-6 py-3 text-14 leading-[16.9px] text-lofi-button transition-colors duration-150 hover:bg-lofi-paper`}
          >
            Learn More
          </a>
        </div>
        <div
          id="preview"
          className="grid aspect-[1000/460] w-full max-w-[1000px] scroll-mt-6 place-items-center bg-lofi-block"
        >
          <span className="text-14 leading-[16.9px] text-lofi-hint">IMAGE PLACEHOLDER</span>
        </div>
      </main>
    </div>
  );
}
