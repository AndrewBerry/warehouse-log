import { useState } from "react";
import { useSessionsStore } from "../features/sessions/session-store";
import {
  Box,
  Button,
  Container,
  Group,
  Popover,
  Title,
} from "@mantine/core";
import { FolderPlusIcon } from "@phosphor-icons/react";

import { SessionsCards } from "../features/sessions/SessionCard";
import { EndSessionModal } from "../features/sessions/EndSessionModal";
import { ManageBoxesModal } from "../features/sessions/ManageBoxesModal";
import { CreateSessionForm } from "../features/sessions/CreateSessionForm";

export const App = () => {
  const [manageSessionId, setManageSessionId] = useState<string | null>(null);
  const [endSessionId, setEndSessionId] = useState<string | null>(null);

  return (
    <>
      <Box
        style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
      >
        <Box
          py="lg"
          style={{ borderBottom: "1px solid var(--mantine-color-gray-3)" }}
        >
          <Container size="md">
            <Group gap="md" justify="space-between" align="center">
              <Title order={1}>Daily Sort Helper</Title>
              <CreateSessionButton />
            </Group>
          </Container>
        </Box>
        <Box py="lg" flex="1" bg="gray.0">
          <Container size="md">
            <SessionsCards
              onManageSession={setManageSessionId}
              onEndSession={setEndSessionId}
            />
          </Container>
        </Box>
      </Box>

      <ManageBoxesModal
        sessionId={manageSessionId}
        onClose={() => setManageSessionId(null)}
      />
      <EndSessionModal
        sessionId={endSessionId}
        onClose={() => setEndSessionId(null)}
      />
    </>
  );
};

const CreateSessionButton = () => {
  const createSession = useSessionsStore((state) => state.createSession);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const onPopoverOpenChanged = (opened: boolean) => {
    setPopoverOpen(opened);
  };

  const togglePopover = () => setPopoverOpen((opened) => !opened);

  const onFormSubmit = (name: string) => {
    const result = createSession(name);
    if (result.ok) {
      setPopoverOpen(false);
    }
  };

  return (
    <Popover
      opened={popoverOpen}
      onChange={onPopoverOpenChanged}
      width={250}
      trapFocus
      position="bottom"
      withArrow
      withOverlay
      shadow="md"
    >
      <Popover.Target>
        <Button
          variant="gradient"
          gradient={{ from: "blue", to: "cyan", deg: 90 }}
          leftSection={<FolderPlusIcon size={24} />}
          onClick={togglePopover}
        >
          Start Session
        </Button>
      </Popover.Target>
      <Popover.Dropdown p="md">
        <CreateSessionForm onSubmit={onFormSubmit} />
      </Popover.Dropdown>
    </Popover>
  );
};

