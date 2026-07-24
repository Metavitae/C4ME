// Supabase's PostgrestError/StorageError/FunctionsError shapes are plain
// objects with a .message field — they are NOT `instanceof Error`, unlike
// AuthError (which is). A naive `e instanceof Error ? e.message : String(e)`
// check silently degrades any of those to "[object Object]" instead of the
// real message. This is the single place that extraction happens now.
export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "object" && e !== null && "message" in e) {
    const message = (e as { message: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  console.log("[errorMessage] Non-standard error shape:", JSON.stringify(e, null, 2));
  return String(e);
}
