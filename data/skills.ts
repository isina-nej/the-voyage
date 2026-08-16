export type SkillFlock = {
  id: string;
  progress: number;
  count: number;
  skills: string[];
};

export const skillFlocks: SkillFlock[] = [
  {
    id: "flock-frontend",
    progress: 0.15,
    count: 7,
    skills: ["React", "Next.js", "TypeScript", "WebGL"],
  },
];
