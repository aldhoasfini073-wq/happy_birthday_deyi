import { randomUUID } from "node:crypto";
import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { SavedNote } from "@/types/birthday";

const notesPath = join(process.cwd(), "src", "data", "notes.json");
const maxSavedNotes = 200;
let writeQueue: Promise<void> = Promise.resolve();

function isSavedNote(value: unknown): value is SavedNote {
  return typeof value === "object"
    && value !== null
    && "id" in value
    && typeof value.id === "string"
    && "text" in value
    && typeof value.text === "string"
    && "createdAt" in value
    && typeof value.createdAt === "string";
}

export async function readNotes() {
  const file = await readFile(notesPath, "utf8");
  const parsed: unknown = JSON.parse(file);
  if (!Array.isArray(parsed) || !parsed.every(isSavedNote)) {
    throw new Error("Stored notes file has an invalid format.");
  }
  return parsed;
}

export function addNote(text: string) {
  const operation = writeQueue.then(async () => {
    const notes = await readNotes();
    const note: SavedNote = { id: randomUUID(), text, createdAt: new Date().toISOString() };
    const updated = [note, ...notes].slice(0, maxSavedNotes);
    const temporaryPath = `${notesPath}.${randomUUID()}.tmp`;

    await writeFile(temporaryPath, JSON.stringify(updated, null, 2), "utf8");
    try {
      await rename(temporaryPath, notesPath);
    } catch (error) {
      await unlink(temporaryPath).catch(() => undefined);
      throw error;
    }

    return note;
  });

  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}
