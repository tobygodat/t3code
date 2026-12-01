import { unsupported } from "./unsupported";

export interface ImagePickerAsset {
  readonly uri: string;
  readonly width: number;
  readonly height: number;
  readonly type?: "image" | "video" | "livePhoto" | "pairedVideo";
  readonly mimeType?: string;
  readonly fileName?: string | null;
  readonly fileSize?: number;
}

export type ImagePickerResult =
  | { readonly canceled: true; readonly assets: null }
  | { readonly canceled: false; readonly assets: ImagePickerAsset[] };

export interface ImagePickerOptions {
  mediaTypes?: Array<"images" | "videos" | "livePhotos">;
  allowsMultipleSelection?: boolean;
  selectionLimit?: number;
  base64?: boolean;
  quality?: number;
  shouldDownloadFromNetwork?: boolean;
}

export const launchImageLibraryAsync = (
  _options?: ImagePickerOptions,
): Promise<ImagePickerResult> => unsupported("The photo library");
