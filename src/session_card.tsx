import { useState } from "react";
import { useSessionsStore } from "./session_store";
import { useShallow } from "zustand/shallow";
import {
  Avatar,
  Box,
  Button,
  Card,
  CheckIcon,
  EmptyState,
  Group,
  NumberInput,
  Popover,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import { RelativeDate } from "./relative_date";
import {
  GearSixIcon,
  RowsPlusBottomIcon,
  SignOutIcon,
  StackPlusIcon,
} from "@phosphor-icons/react";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { Stat } from "./stat";
import { useEndSessionModalStore } from "./end_session_modal";
import { useManageBoxesModalStore } from "./manage_boxes_modal";

export const SessionsCards = () => {
  const sessionIds = useSessionsStore(
    useShallow((state) => state.sessions.map((session) => session.sessionId)),
  );

  return sessionIds.length === 0 ? (
    <Box py="xl">
      <EmptyState
        icon={<RowsPlusBottomIcon />}
        title="No sessions yet"
        description="Click the button above to start a new session"
      />
    </Box>
  ) : (
    <SimpleGrid cols={2}>
      {sessionIds.map((sessionId) => (
        <SessionCard key={sessionId} sessionId={sessionId} />
      ))}
    </SimpleGrid>
  );
};

export const SessionCard = ({ sessionId }: { sessionId: string }) => {
  const session = useSessionsStore((state) =>
    state.sessions.find((search) => search.sessionId === sessionId),
  );
  if (session == null) {
    throw new Error(`Can't find session ID ${sessionId}`);
  }

  const setEndSessionModalSessionId = useEndSessionModalStore(
    (state) => state.setSessionId,
  );

  const setManageBoxesModalSessionId = useManageBoxesModalStore(
    (state) => state.setSessionId,
  );

  return (
    <Card withBorder>
      <Card.Section p="sm" bg={`${session.color}.0`}>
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
      </Card.Section>
      <Card.Section p="sm">
        <Button.Group>
          <AddBoxButton sessionId={sessionId} />
          <Button
            variant="default"
            size="xs"
            leftSection={<GearSixIcon size={18} />}
            onClick={() => setManageBoxesModalSessionId(sessionId)}
          >
            Manage boxes
          </Button>
          <Button
            variant="default"
            size="xs"
            leftSection={<SignOutIcon size={18} />}
            onClick={() => setEndSessionModalSessionId(sessionId)}
          >
            End session
          </Button>
        </Button.Group>
      </Card.Section>
    </Card>
  );
};

const AddBoxButton = ({ sessionId }: { sessionId: string }) => {
  const createBox = useSessionsStore((state) => state.createBox);

  const { sessionColor, totalBoxes, totalWeight } = useSessionsStore(
    useShallow((state) => {
      const session = state.sessions.find(
        (search) => search.sessionId === sessionId,
      );
      if (!session) {
        throw new Error("Unable to find session");
      }

      const { totalBoxes, totalWeight } = session.boxes.reduce(
        ({ totalBoxes, totalWeight }, box) => ({
          totalBoxes: totalBoxes + 1,
          totalWeight: totalWeight + box.weightKg,
        }),
        { totalBoxes: 0, totalWeight: 0 },
      );

      return {
        sessionColor: session.color,
        totalBoxes,
        totalWeight,
      };
    }),
  );

  const [trackBoxFormOpen, setTrackBoxFormOpen] = useState(false);

  const onTrackBoxFormOpenChanged = (opened: boolean) => {
    setTrackBoxFormOpen(opened);
  };

  const toggleTrackBoxFormOpen = () => setTrackBoxFormOpen((opened) => !opened);

  const onAddBoxFormSubmit = (weightKg: number) => {
    createBox(sessionId, weightKg);
    setTrackBoxFormOpen(false);

    notifications.show({
      color: sessionColor,
      title: "Box added!",
      icon: <CheckIcon size={14} />,
      withBorder: true,
      p: "lg",
      message: (
        <SimpleGrid cols={2}>
          <Stat
            label="Total weight (kg)"
            prevValue={totalWeight}
            value={totalWeight + weightKg}
          />
          <Stat
            label="Total boxes"
            prevValue={totalBoxes}
            value={totalBoxes + 1}
          />
        </SimpleGrid>
      ),
    });
  };

  return (
    <Popover
      opened={trackBoxFormOpen}
      onChange={onTrackBoxFormOpenChanged}
      width={250}
      trapFocus
      position="right"
      withArrow
      shadow="md"
    >
      <Popover.Target>
        <Button
          variant="default"
          size="xs"
          leftSection={<StackPlusIcon size={18} />}
          onClick={toggleTrackBoxFormOpen}
        >
          Track a box
        </Button>
      </Popover.Target>
      <Popover.Dropdown p="md">
        <AddBoxForm onSubmit={onAddBoxFormSubmit} />
      </Popover.Dropdown>
    </Popover>
  );
};

const AddBoxForm = ({ onSubmit }: { onSubmit: (weightKg: number) => void }) => {
  const form = useForm<{ weightKg: number }>({
    mode: "uncontrolled",
    validate: {
      weightKg: (value) =>
        value != null && value !== 0 ? null : "Invalid weight",
    },
  });

  return (
    <form onSubmit={form.onSubmit(({ weightKg }) => onSubmit(weightKg))}>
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
            Submit
          </Button>
        </Group>
      </Stack>
    </form>
  );
};
