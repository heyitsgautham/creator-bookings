"use client";

import { Image as ImageIcon, CreditCard, LinkSimple } from "@phosphor-icons/react";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { WEBSITE_COLOR_LOOKS, websiteUrl, type WebsiteColor, type WebsiteFont } from "@/domain/website";
import { Button } from "@/ui/button";
import { ButtonLink } from "@/ui/button-link";
import { useToast } from "@/ui/toast";
import { completeWebsite } from "../actions";
import { BrowserFrame } from "./browser-frame";
import { FONT_CLASS, LookPicker } from "./look-picker";
import { SampleSite, type SampleSiteOwner } from "./sample-site";

const FEATURES = [
  { Icon: ImageIcon, text: "Post exclusive content for your subscribers" },
  { Icon: CreditCard, text: "Sell memberships & one-off unlocks" },
  { Icon: LinkSimple, text: "Replace every other bio link with this one" },
];

type WebsiteBuilderProps = { owner: SampleSiteOwner; initialColor: WebsiteColor; initialFont: WebsiteFont };

/**
 * "Here's your website" (3g). The preview follows the pickers as they change; "Complete Building the Website"
 * saves the look and "Skip to Dashboard" leaves it as saved. Both land on Bookings.
 */
export function WebsiteBuilder({ owner, initialColor, initialFont }: WebsiteBuilderProps) {
  const [color, setColor] = useState(initialColor);
  const [font, setFont] = useState(initialFont);
  const [saving, startSaving] = useTransition();
  const toast = useToast();

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 pb-16 lg:px-12 lg:pb-[159px]">
      <header className="text-center font-inter">
        <h1 className="text-[30px] leading-9 font-bold text-ink-soft">Here&apos;s your website</h1>
        <p className="mt-1 text-15 leading-[18.2px] text-ink-muted">
          Preview and customize the look — you can always change this later.
        </p>
      </header>

      <div className="mt-[42px] grid gap-6 lg:grid-cols-[minmax(0,800px)_512px] lg:gap-x-[23px]">
        <BrowserFrame address={websiteUrl(owner.username)}>
          <div className={FONT_CLASS[font].family} style={{ "--site-accent": WEBSITE_COLOR_LOOKS[color].accent }}>
            <SampleSite owner={owner} />
          </div>
        </BrowserFrame>
        <div className="flex flex-col gap-[13px] lg:pt-1">
          <LookPicker color={color} font={font} onColor={setColor} onFont={setFont} className="lg:flex-1" />
          <ul className="flex flex-col gap-6 rounded-2xl border border-line bg-white p-7 shadow-raised lg:h-[172px]">
            {FEATURES.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 font-inter text-16 leading-[19.4px] text-ink-muted">
                <Icon size={19} className="shrink-0 text-ink-soft" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-[42px] flex flex-col gap-[17px] sm:flex-row">
        <Button
          variant="purple"
          size="lg"
          typeface="inter"
          loading={saving}
          onClick={() =>
            startSaving(async () => {
              try {
                await completeWebsite({ color, font });
              } catch (error) {
                unstable_rethrow(error);
                toast.show({ tone: "neutral", message: "Your look wasn't saved. Check your connection and try again." });
              }
            })
          }
          className="h-16 sm:w-[278px]"
        >
          Complete Building the Website
        </Button>
        <ButtonLink href="/bookings" variant="social" size="lg" typeface="inter" className="h-16 font-normal sm:w-[217px]">
          Skip to Dashboard
        </ButtonLink>
      </div>
    </div>
  );
}
