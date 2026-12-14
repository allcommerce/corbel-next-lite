import { getAnnouncementBar } from "@/lib/sections/server";

import { AnnouncementRotator } from "./rotator";

export const ANNOUNCEMENT_BAR_HANDLE = "announcement-bar";

export async function AnnouncementBar() {
  const bar = await getAnnouncementBar({ handle: ANNOUNCEMENT_BAR_HANDLE });
  if (!bar) return null;
  return (
    <AnnouncementRotator
      labels={{
        dismiss: "Dismiss announcements",
        next: "Next announcement",
        pause: "Pause announcements",
        play: "Play announcements",
        previous: "Previous announcement",
        region: "Announcements",
      }}
      messages={bar.messages}
      rotateSeconds={bar.rotateSeconds}
      scheme={bar.scheme}
    />
  );
}
