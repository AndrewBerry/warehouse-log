export const createFormUrl = ({
  date,
  name,
  totalHours,
  boxCount,
  totalWeightKg,
}: {
  date: string;
  name: string;
  totalHours: number;
  boxCount: number;
  totalWeightKg: number;
}): string => {
  const url = new URL(
    "https://airtable.com/appJzRSFJ3lNy7DLA/pag8Kz8nuo8rtaN1p/form",
  );

  [
    ["fldQ8vVQFhLgsUqxJ", date],
    ["fldolkX7GgBJVZ3lg", name],
    ["fldtr9B5mgDeLlpfN", totalHours.toFixed(2)],
    ["fldnCT9w6m6HfmDlc", boxCount.toString()],
    ["fldDmOqnXF9McGvkN", totalWeightKg.toString()],
  ].forEach(([fieldId, value]) => {
    url.searchParams.append(`prefill_${fieldId}`, value);
  });

  return url.toString();
};
