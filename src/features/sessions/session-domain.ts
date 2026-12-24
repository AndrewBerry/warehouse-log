import type { MantineColor } from "@mantine/core";

export type Session = {
  sessionId: string;
  startedAt: number;
  name: string;
  color: MantineColor;
  boxes: Box[];
};

export type Box = {
  boxId: string;
  weightGrams: number;
  loggedAt: number;
};

export type SessionMetrics = {
  totalBoxes: number;
  totalWeightGrams: number;
  durationHours: number;
};

export type ActionResult =
  | { ok: true }
  | {
      ok: false;
      error: "INVALID_NAME" | "INVALID_WEIGHT" | "SESSION_NOT_FOUND" | "BOX_NOT_FOUND";
    };

export type Clock = () => number;

export const systemClock: Clock = () => Date.now();

export const validateSessionName = (name: string): void => {
  if (name.trim().length === 0) {
    throw new Error("Session name is required");
  }
};

export const validateBoxWeight = (weightGrams: number): void => {
  if (!Number.isSafeInteger(weightGrams) || weightGrams <= 0) {
    throw new Error("Box weight must be greater than zero");
  }
};

export const kilogramsToGrams = (weightKg: number): number =>
  Math.round((weightKg + Number.EPSILON) * 1000);

export const gramsToKilograms = (weightGrams: number): number =>
  weightGrams / 1000;

const weightFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 3,
});

export const formatWeight = (weightGrams: number): string =>
  weightFormatter.format(gramsToKilograms(weightGrams));

export const getSessionMetrics = (
  session: Session,
  at = systemClock(),
): SessionMetrics => ({
  totalBoxes: session.boxes.length,
  totalWeightGrams: session.boxes.reduce(
    (totalWeightGrams, box) => totalWeightGrams + box.weightGrams,
    0,
  ),
  durationHours: Math.max(0, (at - session.startedAt) / (1000 * 60 * 60)),
});

export const getBoxesNewestFirst = (boxes: Box[]): Box[] =>
  [...boxes].sort((left, right) => right.loggedAt - left.loggedAt);
