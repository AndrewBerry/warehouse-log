import { Stat as MantineStat } from "@mantine/core";
import { useEffect, useState } from "react";

export const Stat = ({
  prevValue,
  value,
  label,
}: {
  prevValue?: number;
  value: number;
  label: string;
}) => {
  const [actual, setActual] = useState(prevValue ?? value);

  useEffect(() => {
    if (prevValue == value) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setActual(value);
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [prevValue, value]);

  return <MantineStat label={label} value={actual} animate thousandSeparator />;
};
