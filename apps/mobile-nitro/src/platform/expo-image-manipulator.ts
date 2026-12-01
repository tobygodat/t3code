import { unsupported } from "./unsupported";

export enum SaveFormat {
  JPEG = "jpeg",
  PNG = "png",
  WEBP = "webp",
}

export interface ImageResult {
  readonly uri: string;
  readonly width: number;
  readonly height: number;
  readonly base64?: string;
}

export interface ImageRef {
  readonly width: number;
  readonly height: number;
  release(): void;
  saveAsync(options: {
    format?: SaveFormat;
    compress?: number;
    base64?: boolean;
  }): Promise<ImageResult>;
}

export interface ImageManipulatorContext {
  resize(size: { width?: number | null; height?: number | null }): ImageManipulatorContext;
  renderAsync(): Promise<ImageRef>;
}

export const ImageManipulator = {
  manipulate: (_source: string | ImageRef): ImageManipulatorContext => unsupported("Image editing"),
};
