import {
  Anchor,
  Avatar,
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
  Text,
} from "@mantine/core";
import { create } from "zustand";
import { useSessionsStore } from "./session_store";
import { RelativeDate } from "./relative_date";
import { PencilSimpleIcon, SmileySadIcon, XIcon } from "@phosphor-icons/react";
import { Stat } from "./stat";
import { useShallow } from "zustand/shallow";
import { useForm } from "@mantine/form";
import { useState } from "react";

type ManageBoxesModalState = {
  sessionId: string | null;
};

type ManageBoxesModalActions = {
  setSessionId: (sessionId: string | null) => void;
};

export const useManageBoxesModalStore = create<
  ManageBoxesModalState & ManageBoxesModalActions
>((set) => ({
  sessionId: null,
  setSessionId: (sessionId) => set({ sessionId }),
}));

export const ManageBoxesModal = () => {
  const sessionId = useManageBoxesModalStore((state) => state.sessionId);
  const setSessionId = useManageBoxesModalStore((state) => state.setSessionId);

  return (
    <Modal.Root opened={sessionId != null} onClose={() => setSessionId(null)}>
      <Modal.Overlay />
      <Modal.Content>
        {sessionId != null ? (
          <ManageBoxesModalContent sessionId={sessionId} />
        ) : null}
      </Modal.Content>
    </Modal.Root>
  );
};

const ManageBoxesModalContent = ({ sessionId }: { sessionId: string }) => {
  const session = useSessionsStore(
    useShallow((state) => {
      const session = state.sessions.find(
        (search) => search.sessionId === sessionId,
      );
      if (!session) {
        throw new Error("Unable to find session");
      }

      return {
        ...session,
        totalWeightKg: session.boxes.reduce(
          (sum, box) => sum + box.weightKg,
          0,
        ),
      };
    }),
  );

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
        {session.boxes.length === 0 ? (
          <Box py="xl">
            <EmptyState icon={<SmileySadIcon />} title="No boxes tracked yet" />
          </Box>
        ) : (
          <Stack gap="lg">
            <SimpleGrid cols={2}>
              <Stat label="Total weight (kg)" value={session.totalWeightKg} />
              <Stat label="Total boxes" value={session.boxes.length} />
            </SimpleGrid>

            <Divider />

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
                {session.boxes.toReversed().map((box, index) => (
                  <Table.Tr key={box.boxId}>
                    <Table.Td ta="right">
                      {session.boxes.length - index}
                    </Table.Td>
                    <Table.Td ta="right">
                      <EditWeightButton
                        weightKg={box.weightKg}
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
  weightKg,
  sessionId,
  boxId,
}: {
  weightKg: number;
  sessionId: string;
  boxId: string;
}) => {
  const updateBoxWeight = useSessionsStore((state) => state.updateBoxWeight);

  const [popoverOpen, setPopoverOpen] = useState(false);

  const form = useForm<{ weightKg: number }>({
    mode: "uncontrolled",
    initialValues: {
      weightKg,
    },
    validate: {
      weightKg: (value) =>
        value != null && value !== 0 ? null : "Invalid weight",
    },
  });

  return (
    <Popover
      opened={popoverOpen}
      onChange={(opened) => setPopoverOpen(opened)}
      width={250}
      trapFocus
      position="right"
      withArrow
      shadow="md"
    >
      <Popover.Target>
        <Anchor
          component="button"
          underline="always"
          style={{ cursor: "pointer" }}
          onClick={() => setPopoverOpen(true)}
        >
          {weightKg} <PencilSimpleIcon />
        </Anchor>
      </Popover.Target>
      <Popover.Dropdown>
        <form
          onSubmit={form.onSubmit(({ weightKg }) => {
            updateBoxWeight(sessionId, boxId, weightKg);
            setPopoverOpen(false);
          })}
        >
          <Stack gap="md">
            <NumberInput
              label="Weight (kg)"
              placeholder="0.0"
              size="sm"
              withAsterisk
              allowNegative={false}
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
        <Button variant="default" size="compact-sm">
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
