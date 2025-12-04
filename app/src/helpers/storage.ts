/**
 * Local storage helpers for managing user's notes
 */

export interface StoredNote {
  commitment: string;
  amount: string;
  ownerPubkey: string;
  secret: string;
  index: number;
  blockNumber?: number;
  transactionHash?: string;
  timestamp?: number;
}

const NOTES_STORAGE_KEY = 'starkshield_notes';

/**
 * Save a note to local storage
 */
export function saveNote(note: StoredNote): void {
  const notes = loadNotes();

  // Check if note already exists (by commitment)
  const existingIndex = notes.findIndex(n => n.commitment === note.commitment);

  if (existingIndex >= 0) {
    // Update existing note
    notes[existingIndex] = note;
  } else {
    // Add new note
    notes.push(note);
  }

  localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
}

/**
 * Load all notes from local storage
 */
export function loadNotes(): StoredNote[] {
  const notesJson = localStorage.getItem(NOTES_STORAGE_KEY);

  if (!notesJson) {
    return [];
  }

  try {
    return JSON.parse(notesJson);
  } catch (error) {
    console.error('Failed to parse stored notes:', error);
    return [];
  }
}

/**
 * Clear all notes from local storage
 */
export function clearNotes(): void {
  localStorage.removeItem(NOTES_STORAGE_KEY);
}

/**
 * Get note by commitment
 */
export function getNoteByCommitment(commitment: string): StoredNote | null {
  const notes = loadNotes();
  return notes.find(n => n.commitment === commitment) || null;
}

/**
 * Get total balance from all notes
 */
export function getTotalBalance(): bigint {
  const notes = loadNotes();
  return notes.reduce((total, note) => {
    return total + BigInt(note.amount);
  }, 0n);
}

/**
 * Export all data as JSON
 */
export function exportData(): string {
  const notes = loadNotes();

  return JSON.stringify({
    notes,
    exportedAt: new Date().toISOString()
  }, null, 2);
}

/**
 * Import data from JSON
 */
export function importData(jsonData: string): void {
  try {
    const data = JSON.parse(jsonData);

    if (data.notes && Array.isArray(data.notes)) {
      data.notes.forEach((note: StoredNote) => saveNote(note));
    }
  } catch (error) {
    console.error('Failed to import data:', error);
    throw new Error('Invalid import data format');
  }
}
