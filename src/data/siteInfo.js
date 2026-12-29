// Site facts shared by the pages and the build scripts (sitemap, llms.txt).
export const SITE_URL = "https://www.microjam.xyz";

export const SITE_DESCRIPTION =
  "Micro Jam is a 48-hour Game Jam that runs once every 2 weeks. Join 4,900+ members and compete for $300+ in prizes!";

const count = (value) => value.toLocaleString("en-US");
// Rounded down, so text saved in search results stays true as the numbers grow.
const atLeast = (value) => `${count(Math.floor(value / 100) * 100)}+`;

export const describeSite = (figures) =>
  figures
    ? `Micro Jam is a 48-hour Game Jam that runs once every 2 weeks. ${atLeast(figures.totals.joined)} registrations and ${atLeast(figures.totals.entries)} games submitted across ${figures.totals.jams} jams so far. $300+ in prizes!`
    : SITE_DESCRIPTION;

export const describeFigures = ({ totals, series }) =>
  `Micro Jam has had ${count(totals.joined)} registrations and ${count(totals.entries)} games submitted across ${totals.jams} game jams, counting every Micro Jam, co-hosted events and sign-ups for upcoming jams. ` +
  series.map((s) => `${s.name}: ${s.jams} jams, ${count(s.joined)} registrations, ${count(s.entries)} games.`).join(" ");

export const DISCORD_INVITE_URL = "https://discord.com/invite/micro-jam-1190868995226730616";

// schema.org Person, so search engines connect the name, Hong Kong and Micro Jam.
export const HOST = {
  "@type": "Person",
  "@id": `${SITE_URL}/#host`,
  name: "Tommy Zhou",
  url: "https://tommyzhou.hk",
  jobTitle: "Founder and host of Micro Jam",
  homeLocation: { "@type": "Place", name: "Hong Kong" },
  sameAs: ["https://itch.io/profile/t33dev"],
};

export const AI_POLICY = {
  rule: "From Micro Jam 69 and onwards, games with AI generated assets (art, music, sounds, 3d models, etc) will be disqualified.",
  note: "AI is a tool, not a replacement! Feel free to use AI to help write code or debug, but AI art and sounds are not tolerated at all.",
};

export const FAQS = [
  {
    q: "Where do I vote on games?",
    a: "All official voting happens on the Micro Jam website (microjam.xyz) ... not on itch.io. Only votes on microjam.xyz count toward prizes.",
  },
  {
    q: "If I'm in a team, do all members have to submit the game?",
    a: "No, only one person should submit it. You can add your team members to the game page.",
  },
  {
    q: "Can I submit a game I already made?",
    a: "No, you can only submit games made in the given timeframe.",
  },
  {
    q: "Can I use premade assets?",
    a: "Yes, as long as you have permission to use them, or they're your own.",
  },
  {
    q: "Can I use AI (artificial intelligence)?",
    a: "Yes, AI is allowed.",
  },
  {
    q: "What's a prerequisite?",
    a: "A prerequisite is something your game must follow. It is voted on and released once the Jam starts.",
  },
  {
    q: "Does my game have to follow the theme and prerequisite?",
    a: "No, but both are part of the rating criteria, so try to integrate them into your game.",
  },
  {
    q: "Is there a prize for winning?",
    a: "Yes, we offer numerous prizes. Check the jam page for a full breakdown.",
  },
  {
    q: "Can someone win 2 awards?",
    a: "Yes and no. Someone can win both a top 3 award and a \"Best Ziva / Easel Entry\" award. Their prize includes both awards plus the cash prize.",
  },
];
