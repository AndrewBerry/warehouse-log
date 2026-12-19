import type { MantineColor } from "@mantine/core";
import seedrandom from "seedrandom";

const colors: MantineColor[] = [
  "red",
  "pink",
  "grape",
  "violet",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "green",
  "lime",
  "yellow",
  "orange",
];

export const seededColor = (seed: string): MantineColor => {
  const prng = seedrandom(seed);
  return colors[Math.floor(prng() * colors.length)];
};
