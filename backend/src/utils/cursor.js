export function encodeCursor(docId, sortValue = null) {
  const payload = { id: docId, val: sortValue };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

export function decodeCursor(cursorString) {
  if (!cursorString) return null;
  try {
    const raw = Buffer.from(cursorString, 'base64').toString('utf8');
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
}
