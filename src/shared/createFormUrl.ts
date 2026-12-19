export type DailySortSummary = {
  date: string;
  name: string;
  totalHours: number;
  boxCount: number;
  totalWeightKg: number;
};

const airtableFormUrl =
  import.meta.env.VITE_AIRTABLE_FORM_URL ??
  "https://airtable.com/appJzRSFJ3lNy7DLA/pag8Kz8nuo8rtaN1p/form";

const airtableFields = {
  date: import.meta.env.VITE_AIRTABLE_FIELD_DATE ?? "fldQ8vVQFhLgsUqxJ",
  name: import.meta.env.VITE_AIRTABLE_FIELD_NAME ?? "fldolkX7GgBJVZ3lg",
  totalHours:
    import.meta.env.VITE_AIRTABLE_FIELD_TOTAL_HOURS ??
    "fldtr9B5mgDeLlpfN",
  boxCount:
    import.meta.env.VITE_AIRTABLE_FIELD_BOX_COUNT ??
    "fldnCT9w6m6HfmDlc",
  totalWeightKg:
    import.meta.env.VITE_AIRTABLE_FIELD_TOTAL_WEIGHT ??
    "fldDmOqnXF9McGvkN",
};

export const createFormUrl = ({
  date,
  name,
  totalHours,
  boxCount,
  totalWeightKg,
}: DailySortSummary): string => {
  if (
    Object.values(airtableFields).some(
      (fieldId) => typeof fieldId !== "string" || fieldId.trim().length === 0,
    )
  ) {
    throw new Error("Airtable field configuration is incomplete");
  }

  const url = new URL(airtableFormUrl);

  [
    [airtableFields.date, date],
    [airtableFields.name, name],
    [airtableFields.totalHours, totalHours.toFixed(2)],
    [airtableFields.boxCount, boxCount.toString()],
    [airtableFields.totalWeightKg, totalWeightKg.toString()],
  ].forEach(([fieldId, value]) => {
    url.searchParams.append(`prefill_${fieldId}`, value);
  });

  return url.toString();
};
