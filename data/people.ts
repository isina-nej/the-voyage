export type PassingShipInfo = {
  id: string;
  progress: number;
  title: string;
  lines: string[];
};

export const passingShips: PassingShipInfo[] = [
  {
    id: "about",
    progress: 0.35,
    title: "About",
    lines: ["Creative developer working at the edge of code, motion and story."],
  },
];
