import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { persist } from "zustand/middleware";
import type { MantineColor } from "@mantine/core";
import { seededColor } from "./seeded_color";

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

type SessionWithoutIds = Omit<Session, "sessionId" | "boxes"> & {
  boxes: Omit<Box, "boxId">[];
};

type StoreState = {
  sessions: Session[];
};

type StoreActions = {
  createSession: (name: string) => void;
  removeSession: (sessionId: string) => void;
  createBox: (sessionId: string, weightKg: number) => void;
  removeBox: (sessionId: string, boxId: string) => void;
  updateBoxWeight: (sessionId: string, boxId: string, weightKg: number) => void;
};

const isPersistedSessions = (
  obj: unknown,
): obj is { sessions: SessionWithoutIds[] } => {
  if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
    return false;
  }

  const storeRecord = obj as Record<string, unknown>;
  const sessions = storeRecord.sessions;

  if (!Array.isArray(sessions)) {
    return false;
  }

  return sessions.every((session) => {
    if (
      typeof session !== "object" ||
      session === null ||
      Array.isArray(session)
    ) {
      return false;
    }

    const sessionRecord = session as Record<string, unknown>;

    return (
      typeof sessionRecord.name === "string" &&
      typeof sessionRecord.startedAt === "number" &&
      Array.isArray(sessionRecord.boxes) &&
      sessionRecord.boxes.every((box) => {
        if (typeof box !== "object" || box === null || Array.isArray(box)) {
          return false;
        }

        const boxRecord = box as Record<string, unknown>;

        return (
          typeof boxRecord.weightKg === "number" &&
          typeof boxRecord.loggedAt === "number"
        );
      })
    );
  });
};

export const useSessionsStore = create<StoreState & StoreActions>()(
  persist(
    immer((set) => ({
      sessions: [],
      createSession: (name) =>
        set((state) => {
          state.sessions.push({
            sessionId: crypto.randomUUID(),
            startedAt: Date.now(),
            name,
            color: seededColor(name),
            boxes: [],
          });
        }),
      removeSession: (sessionId) =>
        set((state) => {
          state.sessions = state.sessions.filter(
            (search) => search.sessionId !== sessionId,
          );
        }),
      createBox: (sessionId, weightKg) =>
        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            throw new Error("Session not found");
          }

          session.boxes.push({
            boxId: crypto.randomUUID(),
            loggedAt: Date.now(),
            weightKg,
          });
        }),
      removeBox: (sessionId, boxId) =>
        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            throw new Error("Session not found");
          }

          session.boxes = session.boxes.filter(
            (search) => search.boxId !== boxId,
          );
        }),
      updateBoxWeight: (sessionId, boxId, weightKg) =>
        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            throw new Error("Session not found");
          }

          const box = session.boxes.find((search) => search.boxId === boxId);
          if (box == null) {
            throw new Error("Box not found");
          }

          box.weightKg = weightKg;
        }),
    })),
    {
      name: "WH_SESSIONS",
      partialize: (state) => ({
        sessions: state.sessions.map(({ sessionId, boxes, ...rest }) => ({
          ...rest,
          boxes: boxes.map(({ boxId, ...rest }) => rest),
        })),
      }),
      merge: (persisted, initial) => {
        if (!isPersistedSessions(persisted)) {
          return initial;
        }

        const { sessions, ...rest } = initial;
        return {
          sessions: persisted.sessions.map((session) => ({
            ...session,
            sessionId: crypto.randomUUID(),
            color: seededColor(session.name),
            boxes: session.boxes.map((box) => ({
              ...box,
              boxId: crypto.randomUUID(),
            })),
          })),
          ...rest,
        };
      },
    },
  ),
);
