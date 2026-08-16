export type IslandTheme =
  | "tropical"
  | "rocky"
  | "industrial"
  | "futuristic"
  | "minimal"
  | "volcanic";

export type Project = {
  id: string;
  kind: "project" | "contact";
  title: string;
  tag: string;
  category: string;
  year: string;
  role: string;
  description: string;
  ctaLabel: string;
  islandTheme: IslandTheme;
  /** Journey progress (0-1) where the island sits along the route. */
  progress: number;
  /** Lateral offset from the route spline, [right, up]. */
  offset: [number, number];
  radius: number;
};

export const projects: Project[] = [
  {
    id: "project-01",
    kind: "project",
    title: "Meridian",
    tag: "PROJECT 01",
    category: "Creative Development",
    year: "2026",
    role: "Design & Development",
    description:
      "An interactive brand experience built around generative motion and sound.",
    ctaLabel: "View Case Study",
    islandTheme: "tropical",
    progress: 0.55,
    offset: [46, 0],
    radius: 26,
  },
];

export const CONTACT_NODE: Project = {
  id: "contact",
  kind: "contact",
  title: "Let's build something memorable.",
  tag: "DESTINATION",
  category: "Contact",
  year: "",
  role: "",
  description: "Open to new collaborations and ambitious projects.",
  ctaLabel: "Start a Conversation",
  islandTheme: "minimal",
  progress: 1.0,
  offset: [0, 0],
  radius: 34,
};
