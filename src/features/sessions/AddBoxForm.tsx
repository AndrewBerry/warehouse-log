import { Button, Group, NumberInput, Stack } from "@mantine/core";
import { useForm } from "@mantine/form";

export const AddBoxForm = ({
  onSubmit,
}: {
  onSubmit: (weightKg: number) => void;
}) => {
  const form = useForm<{ weightKg: number }>({
    mode: "uncontrolled",
    validate: {
      weightKg: (value) =>
        value != null && Number.isFinite(value) && value > 0
          ? null
          : "Invalid weight",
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
          autoFocus
          allowNegative={false}
          decimalScale={3}
          hideControls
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
