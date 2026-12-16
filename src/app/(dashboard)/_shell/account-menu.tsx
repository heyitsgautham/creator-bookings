"use client";

import { CaretDown, CaretUp, ClockCountdown, SignOut } from "@phosphor-icons/react";
import { useTransition } from "react";
import { signOutToLanding } from "@/client/auth-client";
import { DEMO_STATES, type DemoState } from "@/domain/demo-state";
import { Avatar } from "@/ui/avatar";
import { Menu, MenuGroup, MenuItem, MenuSeparator } from "@/ui/menu";
import { usePopover } from "@/ui/popover";
import { useToast } from "@/ui/toast";
import { moveToDemoState } from "./account-actions";

type AccountMenuProps = { fullName: string; contact: string; avatarUrl: string };

/** The account block at the bottom of the sidebar. It opens a menu with the demo clock states and sign out. */
export function AccountMenu({ fullName, contact, avatarUrl }: AccountMenuProps) {
  const menu = usePopover();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const jumpTo = (state: DemoState, label: string) =>
    startTransition(async () => {
      await moveToDemoState({ state });
      toast.show({ tone: "neutral", message: `Kabir’s call moved · ${label}` });
    });

  // A failed sign-out says so; a successful one leaves this document for a fresh landing page.
  const signOut = () =>
    startTransition(async () => {
      const result = await signOutToLanding();
      if (!result.ok) toast.show({ tone: "neutral", message: result.error.message });
    });

  return (
    <>
      <button
        type="button"
        {...menu.triggerProps}
        aria-haspopup="menu"
        aria-label={`Account menu for ${fullName}`}
        aria-busy={pending || undefined}
        className="flex h-[63px] w-full items-center gap-3 rounded-xl border border-line bg-white px-2.5 text-left transition-colors duration-150 hover:border-line-strong aria-expanded:border-line-strong"
      >
        <Avatar name={fullName} src={avatarUrl} size={32} variant="account" />
        <span className="flex min-w-0 flex-1 flex-col font-manrope">
          <span className="h-6 truncate text-14 leading-[19.1px] font-semibold text-ink-soft">{fullName}</span>
          <span title={contact} className="mt-px h-4 overflow-hidden text-11 leading-[15px] whitespace-nowrap text-ink-subtle">
            {contact}
          </span>
        </span>
        <span className="flex shrink-0 flex-col gap-px text-ink-muted" aria-hidden>
          <CaretUp size={16} />
          <CaretDown size={16} />
        </span>
      </button>
      <Menu state={menu} label="Account" placement="top-start" offset={8} widthClass="w-[224px]">
        <MenuGroup label="Demo states">
          {DEMO_STATES.map((state) => (
            <MenuItem
              key={state.id}
              icon={<ClockCountdown size={16} className="text-ink-muted" aria-hidden />}
              onSelect={() => jumpTo(state.id, state.label)}
            >
              {state.label}
            </MenuItem>
          ))}
        </MenuGroup>
        <MenuSeparator />
        <MenuItem
          icon={<SignOut size={16} className="text-ink-muted" aria-hidden />}
          onSelect={signOut}
        >
          Sign out
        </MenuItem>
      </Menu>
    </>
  );
}
