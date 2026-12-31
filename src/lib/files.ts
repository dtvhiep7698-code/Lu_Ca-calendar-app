import { getDocumentAsync } from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";

export async function sendJsonFile(name: string, text: string, dialogTitle: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await shareAsync(file.uri, { mimeType: "application/json", dialogTitle });
}

export async function readPickedFile(maxSize: number): Promise<string | null> {
  const { assets } = await getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
  if (!assets) return null;
  const file = new File(assets[0].uri);
  try {
    return file.size > maxSize ? "" : await file.text();
  } finally {
    file.delete();
  }
}
