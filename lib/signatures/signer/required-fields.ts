export const AUTOMATIC_SIGNATURE_FIELD_TYPES = ["date_signed", "signer_name"] as const;

export function signerRequiredProgress<T extends {
  field_type: string;
  required: boolean;
  completed: boolean;
}>(fields: readonly T[]) {
  const actionable = fields.filter((field) => field.required &&
    !AUTOMATIC_SIGNATURE_FIELD_TYPES.some((type) => type === field.field_type));
  const pending = actionable.filter((field) => !field.completed);
  return { total: actionable.length, completed: actionable.length - pending.length, pending };
}
