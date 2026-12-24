import {
  Anchor,
  Box,
  Button,
  Divider,
  EmptyState,
  Group,
  Modal,
  NumberInput,
  Popover,
  SimpleGrid,
  Stack,
  Table,
} from "@mantine/core";
import { useSessionsStore } from "./session-store";
import { RelativeDate } from "../../shared/RelativeDate";
import { PencilSimpleIcon, SmileySadIcon, XIcon } from "@phosphor-icons/react";
import { Stat } from "../../shared/Stat";
import { useShallow } from "zustand/shallow";
import { useForm } from "@mantine/form";
import { useState } from "react";
import {
  formatWeight,
  gramsToKilograms,
  getBoxesNewestFirst,
  getSessionMetrics,
  kilogramsToGrams,
} from "./session-domain";
import { SessionModalHeader } from "./SessionModalHeader";

export const ManageBoxesModal = ({
  sessionId,
  onClose,
}: {
  sessionId: string | null;
  onClose: () => void;
}) => {
  return (
    <Modal.Root opened={sessionId != null} onClose={onClose}>
      <Modal.Overlay />
      <Modal.Content aria-label="Manage boxes">
        {sessionId != null ? (
          <ManageBoxesModalContent sessionId={sessionId} onClose={onClose} />
        ) : null}
      </Modal.Content>
    </Modal.Root>
  );
};

const ManageBoxesModalContent = ({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) => {
  const session = useSessionsStore(
    useShallow((state) => {
      const session = state.sessions.find(
        (search) => search.sessionId === sessionId,
      );
      if (!session) {
        return null;
      }

      return {
        ...session,
        totalWeightGrams: getSessionMetrics(session).totalWeightGrams,
      };
    }),
  );
  if (session == null) {
    return null;
  }

  return (
    <Box>
      <SessionModalHeader
        session={session}
        closeLabel="Close manage boxes"
        onClose={onClose}
      />

      <Box p="md">
        <SimpleGrid cols={2}>
          <Stat
            label="Total weight (kg)"
            value={gramsToKilograms(session.totalWeightGrams)}
            decimalScale={3}
          />
          <Stat label="Total boxes" value={session.boxes.length} />
        </SimpleGrid>
      </Box>

      <Divider />

      <Box p="md">
        {session.boxes.length === 0 ? (
          <Box py="xl">
            <EmptyState icon={<SmileySadIcon />} title="No boxes tracked yet" />
          </Box>
        ) : (
          <Stack gap="lg">
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th ta="right">#</Table.Th>
                  <Table.Th ta="right">Weight (kg)</Table.Th>
                  <Table.Th>When</Table.Th>
                  <Table.Th></Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {getBoxesNewestFirst(session.boxes).map((box, index) => (
                  <Table.Tr key={box.boxId}>
                    <Table.Td ta="right">
                      {session.boxes.length - index}
                    </Table.Td>
                    <Table.Td ta="right">
                      <EditWeightButton
                        weightGrams={box.weightGrams}
                        sessionId={sessionId}
                        boxId={box.boxId}
                      />
                    </Table.Td>
                    <Table.Td>
                      <RelativeDate when={box.loggedAt} />
                    </Table.Td>
                    <Table.Td ta="right">
                      <RemoveBoxButton
                        sessionId={sessionId}
                        boxId={box.boxId}
                      />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Stack>
        )}
      </Box>
    </Box>
  );
};

const EditWeightButton = ({
  weightGrams,
  sessionId,
  boxId,
}: {
  weightGrams: number;
  sessionId: string;
  boxId: string;
}) => {
  const updateBoxWeight = useSessionsStore((state) => state.updateBoxWeight);

  const [popoverOpen, setPopoverOpen] = useState(false);

  const form = useForm<{ weightKg: number }>({
    mode: "uncontrolled",
    initialValues: {
      weightKg: gramsToKilograms(weightGrams),
    },
    validate: {
      weightKg: (value) =>
        value != null && Number.isFinite(value) && value > 0
          ? null
          : "Invalid weight",
    },
  });

  return (
    <Popover
      opened={popoverOpen}
      onChange={(opened) => setPopoverOpen(opened)}
      width={250}
      trapFocus
      position="bottom"
      withArrow
      shadow="md"
    >
      <Popover.Target>
        <Anchor
          component="button"
          underline="always"
          style={{ cursor: "pointer" }}
          aria-label={`Edit weight for box ${boxId}`}
          onClick={() => setPopoverOpen(true)}
        >
          {formatWeight(weightGrams)} <PencilSimpleIcon />
        </Anchor>
      </Popover.Target>
      <Popover.Dropdown>
        <form
          onSubmit={form.onSubmit(({ weightKg }) => {
            updateBoxWeight(sessionId, boxId, kilogramsToGrams(weightKg));
            setPopoverOpen(false);
          })}
        >
          <Stack gap="md">
            <NumberInput
              label="Weight (kg)"
              placeholder="0.0"
              size="sm"
              withAsterisk
              autoFocus
              allowNegative={false}
              decimalScale={3}
              hideControls={true}
              {...form.getInputProps("weightKg")}
            />
            <Group justify="flex-end">
              <Button type="submit" size="sm">
                Update
              </Button>
            </Group>
          </Stack>
        </form>
      </Popover.Dropdown>
    </Popover>
  );
};

const RemoveBoxButton = ({
  sessionId,
  boxId,
}: {
  sessionId: string;
  boxId: string;
}) => {
  const removeBox = useSessionsStore((state) => state.removeBox);

  return (
    <Popover width={200} trapFocus position="right" withArrow shadow="md">
      <Popover.Target>
        <Button
          variant="default"
          size="compact-sm"
          aria-label={`Remove box ${boxId}`}
        >
          <XIcon size={14} />
        </Button>
      </Popover.Target>
      <Popover.Dropdown p="md">
        <Button
          color="red"
          fullWidth
          onClick={() => removeBox(sessionId, boxId)}
        >
          Remove box
        </Button>
      </Popover.Dropdown>
    </Popover>
  );
};
