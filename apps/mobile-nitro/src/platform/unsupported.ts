/** For Expo APIs whose NitroUI version arrives with the screen that needs it. */
export function unsupported(api: string): never {
  throw new Error(`${api} is not available in the NitroUI app yet.`);
}
