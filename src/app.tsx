import { useState } from "react";
import { useSessionsStore } from "./session_store";
import {
  Box,
  Button,
  Container,
  Group,
  Popover,
  Stack,
  TextInput,
  Title,
} from "@mantine/core";
import { FolderPlusIcon } from "@phosphor-icons/react";

import { SessionsCards } from "./session_card";
import { useForm } from "@mantine/form";
import { EndSessionModal } from "./end_session_modal";
import { ManageBoxesModal } from "./manage_boxes_modal";

export const App = () => {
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
            <SessionsCards />
          </Container>
        </Box>
      </Box>

      <ManageBoxesModal />
      <EndSessionModal />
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
    createSession(name);
    setPopoverOpen(false);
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

const CreateSessionForm = ({
  onSubmit,
}: {
  onSubmit: (name: string) => void;
}) => {
  const form = useForm<{ name: string }>({
    mode: "uncontrolled",
    validate: {
      name: (value) => (value != null && value.length > 0 ? null : "Required"),
    },
  });

  return (
    <form onSubmit={form.onSubmit(({ name }) => onSubmit(name))}>
      <Stack gap="md">
        <TextInput
          label="Your Name"
          size="sm"
          withAsterisk
          {...form.getInputProps("name")}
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
