/** What a Server Action returns when it doesn't redirect. */
export type ActionResult<Field extends string = string> =
  | { ok: true }
  | {
      ok: false;
      /** Message for the whole form or action. */
      error?: string;
      /** Messages for individual fields. */
      fieldErrors?: Partial<Record<Field, string>>;
    };
