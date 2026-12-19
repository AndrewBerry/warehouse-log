import {
  Anchor,
  Avatar,
  Box,
  Button,
  Checkbox,
  Divider,
  Group,
  Modal,
  QRCode,
  SimpleGrid,
  Stack,
  Text,
  Timeline,
} from "@mantine/core";
import { create } from "zustand";
import { useSessionsStore } from "./session_store";
import { RelativeDate } from "./relative_date";
import {
  ArrowSquareOutIcon,
  CheckFatIcon,
  ReceiptIcon,
  SignOutIcon,
} from "@phosphor-icons/react";
import { createFormUrl } from "./form_url";
import { formatISO } from "date-fns";
import { useState } from "react";
import { Stat } from "./stat";

type EndSessionModalState = {
  sessionId: string | null;
};

type EndSessionModalActions = {
  setSessionId: (sessionId: string | null) => void;
};

export const useEndSessionModalStore = create<
  EndSessionModalState & EndSessionModalActions
>((set) => ({
  sessionId: null,
  setSessionId: (sessionId) => set({ sessionId }),
}));

export const EndSessionModal = () => {
  const sessionId = useEndSessionModalStore((state) => state.sessionId);
  const setSessionId = useEndSessionModalStore((state) => state.setSessionId);

  return (
    <Modal.Root opened={sessionId != null} onClose={() => setSessionId(null)}>
      <Modal.Overlay />
      <Modal.Content>
        {sessionId != null ? (
          <EndSessionModalContent sessionId={sessionId} />
        ) : null}
      </Modal.Content>
    </Modal.Root>
  );
};

const EndSessionModalContent = ({ sessionId }: { sessionId: string }) => {
  const removeSession = useSessionsStore((state) => state.removeSession);
  const setSessionId = useEndSessionModalStore((state) => state.setSessionId);

  const session = useSessionsStore((state) => {
    const session = state.sessions.find(
      (search) => search.sessionId === sessionId,
    );
    if (!session) {
      throw new Error("Unable to find session");
    }

    return session;
  });
  const totalWeightKg = session.boxes.reduce(
    (sum, box) => sum + box.weightKg,
    0,
  );
  const totalHours = Math.max(
    0,
    (Date.now() - session.startedAt) / (1000 * 60 * 60),
  );
  const formUrl = createFormUrl({
    date: formatISO(new Date(session.startedAt), {
      representation: "date",
    }),
    boxCount: session.boxes.length,
    name: session.name,
    totalHours,
    totalWeightKg,
  });

  const [checkboxChecked, setCheckboxChecked] = useState(false);

  return (
    <Box>
      <Box p="md" bg={`${session.color}.0`}>
        <Group gap="sm" justify="space-between" align="top">
          <Group gap="sm" align="center">
            <Avatar
              radius="xl"
              color={session.color}
              name={session.name}
            ></Avatar>
            <div>
              <Text size="xl">{session.name}</Text>
              <Text size="xs">
                <RelativeDate when={session.startedAt} />
              </Text>
            </div>
          </Group>

          <Modal.CloseButton />
        </Group>
      </Box>

      <Box p="md">
        <Stack gap="lg">
          <SimpleGrid cols={2}>
            <Stat label="Total weight (kg)" value={totalWeightKg} />
            <Stat label="Total boxes" value={session.boxes.length} />
          </SimpleGrid>

          <Divider />

          <Timeline bulletSize={24} lineWidth={2}>
            <Timeline.Item
              bullet={<ReceiptIcon size={12} />}
              title="1. Submit details to the daily sort form"
            >
              <Stack gap="md">
                <Text c="dimmed" size="sm">
                  Scan the QR code below or use the link to access the Daily
                  Sort form.
                </Text>

                <Stack gap="xs" align="center">
                  <QRCode
                    size={240}
                    value={createFormUrl({
                      date: formatISO(new Date(session.startedAt), {
                        representation: "date",
                      }),
                      boxCount: session.boxes.length,
                      name: session.name,
                      totalHours,
                      totalWeightKg,
                    })}
                  />
                  <Text size="xs">
                    <Anchor
                      href={formUrl}
                      target="_blank"
                      rel="nofollow noopener"
                      variant="default"
                      size="compact-sm"
                      underline="always"
                    >
                      Open form <ArrowSquareOutIcon />
                    </Anchor>
                  </Text>
                </Stack>
              </Stack>
            </Timeline.Item>
            <Timeline.Item
              bullet={<CheckFatIcon size={12} />}
              title="2. Confirmation"
            >
              <Stack gap="md">
                <Text c="dimmed" size="sm">
                  Any information not submitted to the Daily Sort form above
                  will be lost.
                </Text>

                <Checkbox
                  checked={checkboxChecked}
                  onChange={(event) =>
                    setCheckboxChecked(event.currentTarget.checked)
                  }
                  label="I have submitted the Daily Sort form"
                />

                <Button
                  color="red"
                  fullWidth
                  disabled={!checkboxChecked}
                  leftSection={<SignOutIcon size={18} />}
                  onClick={() => {
                    setSessionId(null);
                    removeSession(sessionId);
                  }}
                >
                  End session
                </Button>
              </Stack>
            </Timeline.Item>
          </Timeline>
        </Stack>
      </Box>
    </Box>
  );
};
