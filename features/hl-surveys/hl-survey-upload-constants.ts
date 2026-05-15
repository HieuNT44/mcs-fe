/** Chunk size for HL survey CSV uploads (bytes). Shared by client and server. */
export const HL_SURVEY_UPLOAD_CHUNK_BYTES = 512 * 1024;

/** Maximum CSV upload size (bytes). */
export const HL_SURVEY_MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

/** Maximum survey rows returned to the detail table (memory guard). */
export const HL_SURVEY_TABLE_MAX_DATA_ROWS = 15_000;
