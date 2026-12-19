import { Avatar, Box, Group, Modal, Text } from "@mantine/core";
import { RelativeDate } from "../../shared/RelativeDate";
import type { Session } from "./session-domain";

export const SessionModalHeader = ({
  session,
  closeLabel,
  onClose,
}: {
  session: Session;
  closeLabel: string;
  onClose: () => void;
}) => (
  <Box p="md" bg={`${session.color}.0`}>
    <Group gap="sm" justify="space-between" align="center">
      <Group gap="sm" align="center">
        <Avatar radius="xl" color={session.color} name={session.name} />
        <div>
          <Text size="xl">{session.name}</Text>
          <Text size="xs">
            <RelativeDate when={session.startedAt} />
          </Text>
        </div>
      </Group>
      <Modal.CloseButton aria-label={closeLabel} onClick={onClose} />
    </Group>
  </Box>
);
