import { unsupported } from "./unsupported";

export interface DocumentPickerAsset {
  readonly uri: string;
  readonly name: string;
  readonly size?: number;
  readonly mimeType?: string;
}

export type DocumentPickerResult =
  | { readonly canceled: true; readonly assets: null }
  | { readonly canceled: false; readonly assets: DocumentPickerAsset[] };

export const getDocumentAsync = (_options?: {
  multiple?: boolean;
  copyToCacheDirectory?: boolean;
  type?: string | string[];
}): Promise<DocumentPickerResult> => unsupported("The file picker");
