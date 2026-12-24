import {
  Anchor,
  Box,
  Button,
  Checkbox,
  Divider,
  Modal,
  QRCode,
  SimpleGrid,
  Stack,
  Text,
  Timeline,
} from "@mantine/core";
import { useSessionsStore } from "./session-store";
import {
  ArrowSquareOutIcon,
  CheckFatIcon,
  ReceiptIcon,
  SignOutIcon,
} from "@phosphor-icons/react";
import { createFormUrl } from "../../shared/createFormUrl";
import { formatISO } from "date-fns";
import { useState } from "react";
import { Stat } from "../../shared/Stat";
import {
  gramsToKilograms,
  getSessionMetrics,
} from "./session-domain";
import { SessionModalHeader } from "./SessionModalHeader";

export const EndSessionModal = ({
  sessionId,
  onClose,
}: {
  sessionId: string | null;
  onClose: () => void;
}) => {
  return (
    <Modal.Root opened={sessionId != null} onClose={onClose}>
      <Modal.Overlay />
      <Modal.Content aria-label="End session">
        {sessionId != null ? (
          <EndSessionModalContent sessionId={sessionId} onClose={onClose} />
        ) : null}
      </Modal.Content>
    </Modal.Root>
  );
};

const EndSessionModalContent = ({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) => {
  const endSession = useSessionsStore((state) => state.endSession);

  const session = useSessionsStore((state) => {
    const session = state.sessions.find(
      (search) => search.sessionId === sessionId,
    );
    if (!session) return null;

    return session;
  });
  const [checkboxChecked, setCheckboxChecked] = useState(false);

  if (session == null) {
    return null;
  }
  const metrics = getSessionMetrics(session);
  const totalWeightKg = gramsToKilograms(metrics.totalWeightGrams);
  const totalHours = metrics.durationHours;
  const formUrl = createFormUrl({
    date: formatISO(new Date(session.startedAt), {
      representation: "date",
    }),
    boxCount: session.boxes.length,
    name: session.name,
    totalHours,
    totalWeightKg,
  });

  return (
    <Box>
      <SessionModalHeader
        session={session}
        closeLabel="Close end session"
        onClose={onClose}
      />

      <Box p="md">
        <SimpleGrid cols={2}>
          <Stat
            label="Total weight (kg)"
            value={totalWeightKg}
            decimalScale={3}
          />
          <Stat label="Total boxes" value={session.boxes.length} />
        </SimpleGrid>
      </Box>

      <Divider />

      <Box px="md" py="xl">
        <Stack gap="lg">
          <Timeline bulletSize={24} lineWidth={2}>
            <Timeline.Item
              bullet={<ReceiptIcon size={12} />}
              title="1. Submit details to the daily sort form"
            >
              <Stack gap="md">
                <Text c="dimmed" size="sm" hiddenFrom="sm">
                  Click the link below to open the Daily Sort form.
                </Text>
                <Text c="dimmed" size="sm" visibleFrom="sm">
                  Scan the QR code below or use the link to access the Daily
                  Sort form.
                </Text>

                <Stack gap="xs" align="center">
                  <Box visibleFrom="sm">
                    <QRCode size={240} value={formUrl} />
                  </Box>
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
                  label="I have submitted the Daily Sort form and confirmed the details"
                />

                <Button
                  color="red"
                  fullWidth
                  disabled={!checkboxChecked}
                  leftSection={<SignOutIcon size={18} />}
                  onClick={() => {
                    const result = endSession(sessionId);
                    if (result.ok) {
                      onClose();
                    }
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
