import { NOTICE_COOKIE, serializeNoticeMemory, type NoticeMemory } from "@/domain/call-notice";

const ONE_DAY_SECONDS = 24 * 60 * 60;

/** Saves the snooze or dismissal in this browser, so the layout's next server render already knows it. */
export function rememberNotice(memory: NoticeMemory): void {
  document.cookie = `${NOTICE_COOKIE}=${encodeURIComponent(serializeNoticeMemory(memory))}; Path=/; Max-Age=${ONE_DAY_SECONDS}; SameSite=Lax`;
}
