import { Tooltip } from "@mantine/core";
import { formatDistance } from "date-fns";
import type { ReactNode } from "react";
import { create } from "zustand";

const useRelativeDateStore = create(() => ({
  relativeTo: Date.now(),
}));

setInterval(() => {
  useRelativeDateStore.setState(() => ({ relativeTo: Date.now() }));
}, 1000);

export const RelativeDate = ({
  when,
  addSuffix,
  children,
}: {
  when: number;
  addSuffix?: true;
  children?: (value: ReactNode) => ReactNode;
}) => {
  const relativeTo = useRelativeDateStore((store) => store.relativeTo);

  const fromDate = new Date(relativeTo);
  const toDate = new Date(when);

  const value = (
    <Tooltip label={toDate.toLocaleString()} withArrow>
      <span>
        {formatDistance(toDate, fromDate, {
          includeSeconds: true,
          addSuffix,
        })}
      </span>
    </Tooltip>
  );

  return children == null ? value : children(value);
};
