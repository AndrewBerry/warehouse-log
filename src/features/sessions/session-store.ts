import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { createJSONStorage, persist } from "zustand/middleware";
import type { StateStorage } from "zustand/middleware";
import { seededColor } from "../../shared/seededColor";
import {
  validateBoxWeight,
  validateSessionName,
  kilogramsToGrams,
  systemClock,
  type ActionResult,
  type Session,
  type Box,
} from "./session-domain";

type StoreState = {
  sessions: Session[];
};

type StoreActions = {
  createSession: (name: string) => ActionResult;
  endSession: (sessionId: string) => ActionResult;
  createBox: (sessionId: string, weightGrams: number) => ActionResult;
  removeBox: (sessionId: string, boxId: string) => ActionResult;
  updateBoxWeight: (sessionId: string, boxId: string, weightGrams: number) => ActionResult;
};

type PersistedSession = Omit<Session, "sessionId" | "color" | "boxes"> & {
  boxes: Array<Omit<Box, "boxId">>;
};

export const getSessionById = (
  state: StoreState,
  sessionId: string,
): Session | undefined =>
  state.sessions.find((session) => session.sessionId === sessionId);

export const getSessionIds = (state: StoreState): string[] =>
  state.sessions.map((session) => session.sessionId);

const getPersistedSessions = (
  obj: unknown,
): { sessions: PersistedSession[]; hasLegacyWeights: boolean } | null => {
  if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
    return null;
  }

  const storeRecord = obj as Record<string, unknown>;
  const sessions = storeRecord.sessions;

  if (!Array.isArray(sessions)) {
    return null;
  }

  const parsedSessions: PersistedSession[] = [];
  let hasLegacyWeights = false;
  for (const session of sessions) {
    if (
      typeof session !== "object" ||
      session === null ||
      Array.isArray(session)
    ) {
      return null;
    }

    const sessionRecord = session as Record<string, unknown>;
    if (
      typeof sessionRecord.name === "string" &&
      sessionRecord.name.trim().length > 0 &&
      typeof sessionRecord.startedAt === "number" &&
      Number.isFinite(sessionRecord.startedAt) &&
      Array.isArray(sessionRecord.boxes)
    ) {
      const boxes: PersistedSession["boxes"] = [];
      for (const box of sessionRecord.boxes) {
        if (typeof box !== "object" || box === null || Array.isArray(box)) {
          return null;
        }

        const boxRecord = box as Record<string, unknown>;
        if (typeof boxRecord.weightGrams !== "number") {
          hasLegacyWeights = true;
        }
        const weightGrams =
          typeof boxRecord.weightGrams === "number"
            ? boxRecord.weightGrams
            : typeof boxRecord.weightKg === "number" &&
                Number.isFinite(boxRecord.weightKg) &&
                boxRecord.weightKg > 0
              ? kilogramsToGrams(boxRecord.weightKg)
              : NaN;
        if (
          !Number.isSafeInteger(weightGrams) ||
          weightGrams <= 0 ||
          typeof boxRecord.loggedAt !== "number" ||
          !Number.isFinite(boxRecord.loggedAt)
        ) {
          return null;
        }
        boxes.push({ weightGrams, loggedAt: boxRecord.loggedAt });
      }

      parsedSessions.push({
        name: sessionRecord.name,
        startedAt: sessionRecord.startedAt,
        boxes,
      });
    } else {
      return null;
    }
  }

  return { sessions: parsedSessions, hasLegacyWeights };
};

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Storage can be unavailable or full. Keep the in-memory store usable.
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Storage can be unavailable. The in-memory store can still be used.
    }
  },
};

export const useSessionsStore = create<StoreState & StoreActions>()(
  persist(
    immer((set, get) => ({
      sessions: [],
      createSession: (name) => {
        try {
          validateSessionName(name);
        } catch {
          return { ok: false, error: "INVALID_NAME" };
        }

        const trimmedName = name.trim();
        set((state) => {
          state.sessions.push({
            sessionId: crypto.randomUUID(),
            startedAt: systemClock(),
            name: trimmedName,
            color: seededColor(trimmedName),
            boxes: [],
          });
        });
        return { ok: true };
      },
      endSession: (sessionId) => {
        if (!get().sessions.some((session) => session.sessionId === sessionId)) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }

        set((state) => {
          state.sessions = state.sessions.filter(
            (search) => search.sessionId !== sessionId,
          );
        });
        return { ok: true };
      },
      createBox: (sessionId, weightGrams) => {
        try {
          validateBoxWeight(weightGrams);
        } catch {
          return { ok: false, error: "INVALID_WEIGHT" };
        }

        if (!get().sessions.some((session) => session.sessionId === sessionId)) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }

        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            return;
          }

          session.boxes.push({
            boxId: crypto.randomUUID(),
            loggedAt: systemClock(),
            weightGrams,
          });
        });
        return { ok: true };
      },
      removeBox: (sessionId, boxId) => {
        const session = get().sessions.find(
          (search) => search.sessionId === sessionId,
        );
        if (session == null) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }
        if (!session.boxes.some((box) => box.boxId === boxId)) {
          return { ok: false, error: "BOX_NOT_FOUND" };
        }

        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            return;
          }

          session.boxes = session.boxes.filter(
            (search) => search.boxId !== boxId,
          );
        });
        return { ok: true };
      },
      updateBoxWeight: (sessionId, boxId, weightGrams) => {
        try {
          validateBoxWeight(weightGrams);
        } catch {
          return { ok: false, error: "INVALID_WEIGHT" };
        }

        const session = get().sessions.find(
          (search) => search.sessionId === sessionId,
        );
        if (session == null) {
          return { ok: false, error: "SESSION_NOT_FOUND" };
        }
        if (!session.boxes.some((box) => box.boxId === boxId)) {
          return { ok: false, error: "BOX_NOT_FOUND" };
        }

        set((state) => {
          const session = state.sessions.find(
            (search) => search.sessionId === sessionId,
          );
          if (session == null) {
            return;
          }

          const box = session.boxes.find((search) => search.boxId === boxId);
          if (box == null) {
            return;
          }

          box.weightGrams = weightGrams;
        });
        return { ok: true };
      },
    })),
    {
      name: "WH_SESSIONS",
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        sessions: state.sessions.map(({ name, startedAt, boxes }) => ({
          name,
          startedAt,
          boxes: boxes.map(({ weightGrams, loggedAt }) => ({
            weightGrams,
            loggedAt,
          })),
        })),
      }),
      merge: (persisted, initial) => {
        const persistedSessions = getPersistedSessions(persisted);
        if (persistedSessions == null) {
          console.warn("Ignoring invalid persisted warehouse session data");
          try {
            const rawValue = safeStorage.getItem("WH_SESSIONS");
            if (typeof rawValue === "string") {
              window.localStorage.setItem("WH_SESSIONS.backup", rawValue);
            }
          } catch {
            // A backup is best-effort if browser storage is unavailable.
          }
          return initial;
        }

        if (persistedSessions.hasLegacyWeights) {
          safeStorage.setItem(
            "WH_SESSIONS",
            JSON.stringify({
              state: {
                sessions: persistedSessions.sessions.map(
                  ({ name, startedAt, boxes }) => ({
                    name,
                    startedAt,
                    boxes: boxes.map(({ weightGrams, loggedAt }) => ({
                      weightGrams,
                      loggedAt,
                    })),
                  }),
                ),
              },
              version: 0,
            }),
          );
        }

        return {
          ...initial,
          sessions: persistedSessions.sessions.map((session) => ({
            ...session,
            name: session.name.trim(),
            sessionId: crypto.randomUUID(),
            color: seededColor(session.name),
            boxes: session.boxes.map((box) => ({
              ...box,
              boxId: crypto.randomUUID(),
            })),
          })),
        };
      },
    },
  ),
);
