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
  weightKg: number;
  loggedAt: number;
};

export type SessionMetrics = {
  totalBoxes: number;
  totalWeightKg: number;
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

export const validateBoxWeight = (weightKg: number): void => {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new Error("Box weight must be greater than zero");
  }
};

export const normalizeBoxWeight = (weightKg: number): number =>
  Math.round((weightKg + Number.EPSILON) * 1000) / 1000;

export const getSessionMetrics = (
  session: Session,
  at = systemClock(),
): SessionMetrics => ({
  totalBoxes: session.boxes.length,
  totalWeightKg: session.boxes.reduce(
    (totalWeightKg, box) => totalWeightKg + box.weightKg,
    0,
  ),
  durationHours: Math.max(0, (at - session.startedAt) / (1000 * 60 * 60)),
});

export const getBoxesNewestFirst = (boxes: Box[]): Box[] =>
  [...boxes].sort((left, right) => right.loggedAt - left.loggedAt);
