/**
 * Quote one word for the device-side shell.
 *
 * `adb shell a b c` joins its arguments with spaces and lets the device shell split
 * them again, so a path with spaces (or any shell metacharacter) must arrive as a
 * single quoted word. Inside single quotes sh treats everything literally; an embedded
 * single quote is closed, escaped and reopened (`'\''`), the standard POSIX idiom.
 */
export function quoteForDeviceShell(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}
