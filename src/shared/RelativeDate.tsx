import { Tooltip } from "@mantine/core";
import { formatDistance } from "date-fns";
import type { ReactNode } from "react";
import { useNow } from "./useNow";

export const RelativeDate = ({
  when,
  addSuffix,
  children,
}: {
  when: number;
  addSuffix?: true;
  children?: (value: ReactNode) => ReactNode;
}) => {
  const relativeTo = useNow();

  const fromDate = new Date(relativeTo);
  const toDate = new Date(when);

  const value = (
    <Tooltip label={toDate.toLocaleString()} withArrow>
      <time dateTime={toDate.toISOString()}>
        {formatDistance(toDate, fromDate, {
          includeSeconds: true,
          addSuffix,
        })}
      </time>
    </Tooltip>
  );

  return children == null ? value : children(value);
};
