/** Social follow rewards: staff verify the follow in store and grant the free time by phone number. */
export const FOLLOW_PLATFORMS = ["instagram", "youtube"] as const;
export type FollowPlatform = (typeof FOLLOW_PLATFORMS)[number];
export const FOLLOW_REWARD_MINUTES = 30;

export const FOLLOW_REWARDS: Record<FollowPlatform, { name: string; action: string; emoji: string; url: string }> = {
  instagram: {
    name: "Instagram",
    action: "Follow us on Instagram",
    emoji: "📸",
    url: "https://www.instagram.com/clashofconsoles/?hl=en",
  },
  youtube: {
    name: "YouTube",
    action: "Subscribe on YouTube",
    emoji: "▶️",
    url: "https://www.youtube.com/@ClashofConsoles.Gamingcafe",
  },
};
