import {
  CaretDown,
  Image as ImageIcon,
  InstagramLogo,
  Lightning,
  Lock,
  PaperPlaneTilt,
  Play,
  PushPin,
  SealCheck,
  TiktokLogo,
  VideoCamera,
  YoutubeLogo,
} from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { cx } from "@/ui/cx";

/*
 * The creator website inside the 3g browser frame, authored at its real 1440 px desktop size. The Figma shows it
 * scaled by 791 / 1440, so every size here is a Figma size divided by 0.5493. Its posts, plans and banner are
 * sample content; the name, photo and address are the creator's own. Accent-coloured parts read --site-accent.
 */

export type SampleSiteOwner = { fullName: string; username: string; avatarUrl: string };

const HIGHLIGHTS = ["Yoga", "Recipes", "Studio", "Q&A", "Travel", "Tips"];

function Meta({ children, badge }: { children: ReactNode; badge?: ReactNode }) {
  return (
    <div className="flex h-5 items-center justify-between text-13 leading-[17px] text-ink-subtle">
      <div className="flex items-center gap-[7px]">{children}</div>
      {badge}
    </div>
  );
}

function Caption({ children }: { children: ReactNode }) {
  return <p className="text-16 leading-[20.8px] font-medium text-ink-soft">{children}</p>;
}

function Divider() {
  return <div aria-hidden className="h-px shrink-0 bg-surface-mist" />;
}

function Badge({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cx("flex h-[22px] items-center gap-1 rounded-[7px] px-[9px] text-11 leading-[14.4px] font-semibold", className)}>
      {children}
    </span>
  );
}

function Tile({ size, className, children }: { size: 20 | 24; className?: string; children?: ReactNode }) {
  return (
    <div className={cx("relative grid place-items-center bg-site-media text-ink-soft", className)}>
      <ImageIcon size={size} aria-hidden />
      {children}
    </div>
  );
}

function Duration({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cx("absolute rounded-[7px] bg-black/55 px-[9px] py-[3.6px] text-12 leading-[15.6px] font-semibold text-white", className)}>
      {children}
    </span>
  );
}

/* The Figma spaces its two plan cards differently: 5 and 9 px gaps on Community, 6 px throughout on Inner Circle. */
function SubscribePlan({ name, price, perks, spacing }: { name: string; price: string; perks: string; spacing: "loose" | "tight" }) {
  return (
    <div className={cx("flex flex-col rounded-2xl border border-line bg-surface-stone p-5", spacing === "loose" ? "gap-[9px]" : "gap-1.5")}>
      <div className={cx("flex flex-col", spacing === "loose" ? "gap-[5px]" : "gap-1.5")}>
        <p className="text-16 leading-[20.8px] font-semibold text-ink-soft">{name}</p>
        <p className="flex items-baseline gap-0.5">
          <span className="text-[22px] leading-[28.6px] font-semibold text-ink-soft">{price}</span>
          <span className="text-13 leading-[17px] text-ink-subtle">/mo</span>
        </p>
      </div>
      <p className="text-13 leading-[17px] text-ink-muted">{perks}</p>
      <span className="grid h-[49px] place-items-center rounded-lg bg-(--site-accent) text-16 font-semibold text-white">Subscribe</span>
    </div>
  );
}

function ProfileColumn({ owner }: { owner: SampleSiteOwner }) {
  return (
    <div className="flex w-[384px] shrink-0 flex-col gap-[25px]">
      <div className="h-[623px] overflow-hidden rounded-t-[24px] rounded-b-[16px] bg-surface-stone">
        <div className="relative h-[400px] overflow-hidden rounded-[24px] bg-[url(/website-preview/cover.jpg)] bg-cover bg-center">
          <div className="absolute inset-x-0 top-[206px] h-[346px] bg-linear-to-b from-transparent to-black/60" />
        </div>
        <div className="relative -mt-[52px] flex flex-col items-center gap-[15px] px-[22px]">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="size-[107px] rounded-full border-[3px] border-(--site-accent) bg-white bg-cover bg-center"
              style={{ backgroundImage: `url(${owner.avatarUrl})` }}
            />
            <p className="flex items-center gap-1.5">
              <span className="text-[22px] leading-[28.6px] font-semibold text-ink-soft">{owner.fullName}</span>
              <SealCheck size={18} className="text-ink-muted" aria-hidden />
            </p>
          </div>
          <p className="text-center text-14 leading-[18.2px] text-ink-muted">
            Yoga teacher &amp; wellness coach · slow living advocate. Sharing what’s helping me build a life that feels good,
            one mindful step at a time <span className="font-semibold text-(--site-accent)">see more</span>
          </p>
          <div className="flex w-full items-center gap-2.5">
            <span className="grid h-[49px] flex-1 place-items-center rounded-lg bg-(--site-accent) text-16 font-semibold text-white">
              Send Enquiry
            </span>
            <span className="flex h-[47px] flex-1 items-center justify-center gap-[5px] rounded-xl border border-line bg-white text-16 font-semibold text-ink-soft">
              Connect
              <CaretDown size={14} aria-hidden />
            </span>
          </div>
        </div>
      </div>
      <div className="flex h-[144px] flex-col gap-[18px] overflow-hidden rounded-2xl bg-surface-stone p-[13px]">
        <p className="text-18 font-semibold text-ink-soft">Highlights</p>
        <div className="flex gap-2">
          {HIGHLIGHTS.map((label) => (
            <div key={label} className="flex w-[60px] shrink-0 flex-col items-center gap-1.5">
              <div className="size-[60px] rounded-xl bg-[url(/auth/brand-mark.png)] bg-cover" />
              <span className="text-10 font-medium text-ink-muted">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FeedColumn() {
  return (
    <div className="flex w-[550px] shrink-0 flex-col gap-[14px]">
      <div className="flex gap-2.5">
        {["All", "Members Only", "Public"].map((filter, index) => (
          <span
            key={filter}
            className={cx(
              "flex h-[38px] items-center rounded-full px-4 text-14 font-semibold",
              index === 0 ? "bg-ink-soft text-white" : "border border-line bg-white text-ink-muted",
            )}
          >
            {filter}
          </span>
        ))}
      </div>
      <p className="h-6 text-15 font-semibold text-ink-soft">Recent</p>

      <article className="flex flex-col gap-3 pb-[9px]">
        <Meta>
          <span className="flex items-center gap-[5px] font-semibold">
            <PushPin size={13} aria-hidden />
            Pinned
          </span>
          <span>1h ago</span>
        </Meta>
        <div className="grid h-[340px] grid-cols-[319fr_113fr_113fr] grid-rows-2 gap-[3px] overflow-hidden rounded-2xl">
          <Tile size={24} className="row-span-2" />
          <Tile size={20} />
          <Tile size={20} />
          <Tile size={20} />
          <Tile size={20}>
            <span className="absolute inset-0 grid place-items-center bg-black/60 text-24 font-semibold text-white">+3</span>
          </Tile>
        </div>
        <Caption>Sunday market haul + what’s in my studio bag this week</Caption>
      </article>
      <Divider />

      <article className="flex flex-col gap-[9px] pb-[7px]">
        <Meta>2h ago</Meta>
        <Caption>
          Three things I wish someone told me before my first year of teaching yoga: your body will not look like your
          students’ bodies, rest is a practice not a reward, and the...
        </Caption>
        <p className="text-13 leading-[17px] font-semibold text-ink">see more</p>
      </article>
      <Divider />

      <article className="flex flex-col gap-[9px] pb-[9px]">
        <Meta>5h ago</Meta>
        <div className="grid h-[340px] grid-cols-[319fr_228fr] grid-rows-2 gap-[3px] overflow-hidden rounded-2xl">
          <Tile size={24} className="row-span-2" />
          <Tile size={24} />
          <Tile size={24} />
        </div>
        <div className="mt-[5.6px]">
          <Caption>Studio shoot</Caption>
        </div>
      </article>
      <Divider />

      <article className="flex flex-col gap-[7px] pb-[9px]">
        <Meta>18h ago</Meta>
        <div className="relative mx-auto grid h-[440px] w-[248px] place-items-center rounded-2xl bg-site-video">
          <span className="grid size-[53px] place-items-center rounded-full bg-white/92 text-ink-soft">
            <Play size={18} weight="fill" aria-hidden />
          </span>
          <Duration className="right-[11px] bottom-[11px]">0:48</Duration>
        </div>
        <div className="mt-[9px]">
          <Caption>Quick tip: reset your breath before a hard set</Caption>
        </div>
      </article>
      <Divider />

      <article className="flex flex-col gap-[6px]">
        <Meta badge={<Badge className="bg-site-new text-site-new-text">New Post</Badge>}>20h ago</Meta>
        <Caption>“Zone 2 cardio this week — who’s in?”</Caption>
      </article>
      <Divider />

      <article className="flex flex-col gap-[9px]">
        <Meta
          badge={
            <Badge className="bg-site-locked text-site-locked-text">
              <Lock size={11} aria-hidden />
              PPV
            </Badge>
          }
        >
          2 days ago
        </Meta>
        <div className="relative grid h-[310px] place-items-center overflow-hidden rounded-2xl bg-site-video">
          <VideoCamera size={29} className="absolute text-white/40" aria-hidden />
          <div className="absolute inset-0 bg-black/42" />
          <div className="relative flex flex-col items-center gap-3 text-white">
            <Lock size={24} aria-hidden />
            <span className="flex h-[38px] items-center rounded-[10px] bg-white px-4 text-14 font-semibold text-ink-soft">
              Unlock · ₹99
            </span>
          </div>
          <Duration className="top-4 left-4">16:9</Duration>
          <Duration className="right-[11px] bottom-[11px]">0:32</Duration>
        </div>
        <Caption>Full studio walkthrough + gear list (members bonus cut)</Caption>
      </article>
      <Divider />

      <article className="flex flex-col gap-[9px]">
        <Meta>2d ago</Meta>
        {[
          { option: "HIIT", share: 62 },
          { option: "Yoga Flow", share: 38 },
        ].map(({ option, share }) => (
          <div key={option} className="relative flex h-10 items-center justify-between overflow-hidden rounded-[10px] bg-surface-mist px-[13px]">
            <span className="absolute inset-y-0 left-0 rounded-[10px] bg-(--site-accent)/14" style={{ width: `${share}%` }} />
            <span className="relative text-14 font-medium text-ink-soft">{option}</span>
            <span className="relative text-13 font-semibold text-ink-muted">{share}%</span>
          </div>
        ))}
        <Caption>Which workout style should I cover next week?</Caption>
      </article>
      <Divider />

      <article className="flex flex-col gap-[9px]">
        <Meta badge={<Badge className="bg-site-members text-site-members-text">Members</Badge>}>4 days ago</Meta>
        <div className="relative grid h-[340px] grid-cols-[319fr_113fr_113fr] grid-rows-2 gap-[3px] overflow-hidden rounded-2xl">
          <Tile size={24} className="row-span-2" />
          <Tile size={20} />
          <Tile size={20} />
          <Tile size={20} />
          <Tile size={20} />
          <div className="absolute inset-0 grid place-items-center bg-black/42">
            <span className="flex h-[38px] items-center gap-1.5 rounded-[10px] bg-white px-4 text-14 font-semibold text-ink-soft">
              <Lock size={14} aria-hidden />
              Unlock · ₹99
            </span>
          </div>
        </div>
        <Caption>Behind the scenes prepping for next month’s workshop</Caption>
      </article>
      <Divider />

      <article className="flex flex-col gap-[9px]">
        <Meta>4d ago</Meta>
        <div className="flex h-[60px] items-center gap-2.5 rounded-[14px] bg-surface-mist px-[11px]">
          <span className="grid size-[38px] place-items-center rounded-full bg-ink-soft text-white">
            <Play size={14} weight="fill" aria-hidden />
          </span>
          <span aria-hidden className="flex flex-1 items-center gap-1">
            {[5, 20, 27, 25, 13, 15, 25, 27, 20, 5, 20, 27, 25, 13, 15, 25, 27, 20, 7, 20, 27, 25, 13, 15, 25, 27, 20, 7, 22, 27, 24, 13, 15, 25].map(
              (height, index) => (
                // The waveform is fixed sample data, so its position is its identity.
                <span key={index} className="w-1 rounded-sm bg-ink-subtle" style={{ height }} />
              ),
            )}
          </span>
          <span className="text-13 font-semibold text-ink-muted">1:12</span>
        </div>
        <Caption>Voice note: staying consistent when motivation dips</Caption>
      </article>
      <Divider />

      <article className="flex flex-col gap-[9px] pb-10">
        <Meta>6d ago</Meta>
        <div className="h-[280px] rounded-2xl bg-[url(/website-preview/flatlay.jpg)] bg-cover bg-center" />
        <Caption>Morning routine flatlay</Caption>
      </article>
    </div>
  );
}

function SideColumn() {
  return (
    <div className="flex w-[300px] shrink-0 flex-col gap-[25px]">
      <div className="flex flex-col items-center gap-2">
        <div className="relative h-[280px] w-full overflow-hidden rounded-[24px] bg-[linear-gradient(128deg,var(--site-accent)_3%,var(--color-site-night)_72%)]">
          <span aria-hidden className="absolute -top-20 left-40 size-[220px] rounded-full bg-white/8" />
          <span className="absolute top-5 left-5 flex h-6 items-center gap-1.5 rounded-lg bg-white/16 px-[9px] text-11 leading-[14.4px] font-semibold text-white">
            <span className="size-[5.5px] rounded-full bg-site-live" />
            UPCOMING EVENT
          </span>
          <div className="absolute bottom-5 left-5 flex flex-col items-start">
            <p className="text-20 leading-[26px] font-semibold text-white">
              Live Q&amp;A: Building a<br />
              Slow Morning Routine
            </p>
            <p className="mt-3 text-13 leading-[17px] text-white/75">Sun, Aug 24 · 7:00 PM</p>
            <span className="mt-1.5 flex h-[35px] items-center rounded-[10px] bg-white px-4 text-13 font-semibold text-ink-soft">
              Set Reminder
            </span>
          </div>
        </div>
        <div aria-hidden className="flex gap-1.5">
          <span className="h-[5.5px] w-4 rounded-full bg-ink-soft" />
          <span className="size-[5.5px] rounded-full bg-line" />
          <span className="size-[5.5px] rounded-full bg-line" />
        </div>
      </div>
      <div className="flex flex-col gap-[13px]">
        <div className="flex items-center justify-between">
          <p className="text-18 font-semibold text-ink-soft">Subscriptions</p>
          <p className="text-13 leading-[17px] font-semibold text-ink">View all ›</p>
        </div>
        <SubscribePlan name="Community" price="₹199" perks="Community posts & Lives" spacing="loose" />
        <SubscribePlan name="Inner Circle" price="₹599" perks="Everything + 1:1 access" spacing="tight" />
      </div>
    </div>
  );
}

/** The sample creator website, 1440 px wide. The caller scales it and picks its font and accent. */
export function SampleSite({ owner }: { owner: SampleSiteOwner }) {
  return (
    <div className="w-[1440px] bg-white">
      <header className="flex h-[73px] justify-between border-b border-line px-10">
        <nav className="flex items-start gap-8 pt-6 text-16 leading-[20.8px] font-semibold">
          <span className="relative text-ink-soft">
            Home
            <span className="absolute inset-x-0 -bottom-[4.5px] h-[2px] bg-ink-soft" />
          </span>
          <span className="text-ink-muted">Exclusive</span>
        </nav>
        <div className="flex items-start gap-[22px] pt-4 text-16 font-semibold">
          <span className="mt-[16px] leading-[20.8px] text-ink-soft">Log In</span>
          <div className="flex items-start gap-4">
            <span className="flex h-[49px] items-center rounded-lg bg-(--site-accent) px-6 text-white">Join</span>
            <span className="mt-0.5 grid size-9 place-items-center rounded-full bg-surface-warm text-ink-soft">
              <PaperPlaneTilt size={16} aria-hidden />
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-[1280px] justify-between pt-[49px]">
        <ProfileColumn owner={owner} />
        <FeedColumn />
        <SideColumn />
      </main>
      <footer className="mt-10 border-t border-line px-20 pt-8 pb-10">
        <div className="flex items-center justify-between text-14 font-semibold">
          <span className="flex items-center gap-2 text-ink-muted">
            <Lightning size={16} aria-hidden />
            Powered by Creators.app
          </span>
          <span className="flex items-center gap-3 text-ink-soft">
            <InstagramLogo size={20} aria-hidden />
            <YoutubeLogo size={20} aria-hidden />
            <TiktokLogo size={20} aria-hidden />
            <span className="ml-1">2.4K Subscribers</span>
          </span>
        </div>
        <div className="my-6 h-px bg-surface-mist" />
        <div className="flex items-center justify-between">
          <span className="text-13 text-ink-subtle">
            © 2026 {owner.fullName} · creators.app/{owner.username}
          </span>
          <span className="rounded-[10px] border border-line bg-surface-stone px-5 py-2.5 text-14 font-semibold text-ink-soft">
            Create your own website
          </span>
        </div>
      </footer>
    </div>
  );
}
