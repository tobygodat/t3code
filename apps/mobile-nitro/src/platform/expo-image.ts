import { unsupported } from "./unsupported";

export interface ImageRef {
  readonly width: number;
  readonly height: number;
  release(): void;
}

export const Image = {
  loadAsync: (
    _source: string,
    _options?: { maxWidth?: number; maxHeight?: number },
  ): Promise<ImageRef> => unsupported("expo-image loadAsync"),
  writeToCacheAsync: (_image: ImageRef, _cacheKey: string): Promise<void> =>
    unsupported("expo-image writeToCacheAsync"),
  getCachePathAsync: (_cacheKey: string): Promise<string | null> =>
    unsupported("expo-image getCachePathAsync"),
};
