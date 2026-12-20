import { Button, Group, Stack, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";

export const CreateSessionForm = ({
  onSubmit,
}: {
  onSubmit: (name: string) => void;
}) => {
  const form = useForm<{ name: string }>({
    mode: "uncontrolled",
    validate: {
      name: (value) =>
        value != null && value.trim().length > 0 ? null : "Required",
    },
  });

  return (
    <form onSubmit={form.onSubmit(({ name }) => onSubmit(name))}>
      <Stack gap="md">
        <TextInput
          label="Your Name"
          size="sm"
          withAsterisk
          autoFocus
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
