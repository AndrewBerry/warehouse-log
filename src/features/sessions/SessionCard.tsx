import { useState } from "react";
import { useMediaQuery } from "@mantine/hooks";
import { useSessionsStore } from "./session-store";
import { useShallow } from "zustand/shallow";
import {
  Avatar,
  Box,
  Button,
  Card,
  CheckIcon,
  EmptyState,
  Group,
  Popover,
  SimpleGrid,
  Text,
  useMantineTheme,
} from "@mantine/core";
import { RelativeDate } from "../../shared/RelativeDate";
import {
  GearSixIcon,
  RowsPlusBottomIcon,
  SignOutIcon,
  StackPlusIcon,
} from "@phosphor-icons/react";
import { notifications } from "@mantine/notifications";
import { Stat } from "../../shared/Stat";
import {
  gramsToKilograms,
  getSessionMetrics,
  kilogramsToGrams,
} from "./session-domain";
import { AddBoxForm } from "./AddBoxForm";

export const SessionsCards = ({
  onManageSession,
  onEndSession,
}: {
  onManageSession: (sessionId: string) => void;
  onEndSession: (sessionId: string) => void;
}) => {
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
    <SimpleGrid cols={{ base: 1, sm: 2 }}>
      {sessionIds.map((sessionId) => (
        <SessionCard
          key={sessionId}
          sessionId={sessionId}
          onManage={() => onManageSession(sessionId)}
          onEnd={() => onEndSession(sessionId)}
        />
      ))}
    </SimpleGrid>
  );
};

export const SessionCard = ({
  sessionId,
  onManage,
  onEnd,
}: {
  sessionId: string;
  onManage: () => void;
  onEnd: () => void;
}) => {
  const theme = useMantineTheme();
  const isLargeScreen = useMediaQuery(
    `(min-width: ${theme.breakpoints.sm})`,
  );
  const session = useSessionsStore((state) =>
    state.sessions.find((search) => search.sessionId === sessionId),
  );
  if (session == null) {
    return null;
  }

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
        <Button.Group
          orientation={isLargeScreen ? "horizontal" : "vertical"}
        >
          <AddBoxButton sessionId={sessionId} />
          <Button
            variant="default"
            size="xs"
            fw="normal"
            leftSection={<GearSixIcon size={18} />}
            onClick={onManage}
          >
            Manage boxes
          </Button>
          <Button
            variant="default"
            size="xs"
            fw="normal"
            leftSection={<SignOutIcon size={18} />}
            onClick={onEnd}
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

  const { sessionColor, totalBoxes, totalWeightGrams } = useSessionsStore(
    useShallow((state) => {
      const session = state.sessions.find(
        (search) => search.sessionId === sessionId,
      );
      if (!session) {
        return {
          sessionColor: "blue",
          totalBoxes: 0,
          totalWeightGrams: 0,
        };
      }

      const metrics = getSessionMetrics(session);

      return {
        sessionColor: session.color,
        totalBoxes: metrics.totalBoxes,
        totalWeightGrams: metrics.totalWeightGrams,
      };
    }),
  );

  const [trackBoxFormOpen, setTrackBoxFormOpen] = useState(false);

  const onTrackBoxFormOpenChanged = (opened: boolean) => {
    setTrackBoxFormOpen(opened);
  };

  const toggleTrackBoxFormOpen = () => setTrackBoxFormOpen((opened) => !opened);

  const onAddBoxFormSubmit = (weightKg: number) => {
    const weightGrams = kilogramsToGrams(weightKg);
    const result = createBox(sessionId, weightGrams);
    if (!result.ok) {
      return;
    }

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
            prevValue={gramsToKilograms(totalWeightGrams)}
            value={gramsToKilograms(totalWeightGrams + weightGrams)}
            decimalScale={3}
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
      position="bottom"
      withArrow
      shadow="md"
    >
      <Popover.Target>
        <Button
          variant="default"
          size="xs"
          fw="normal"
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
