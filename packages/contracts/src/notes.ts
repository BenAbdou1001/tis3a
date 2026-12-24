/** One line not to forget. Response of GET /v1/notes/list (open notes of every area, newest first, at most 200), create and update. */
export interface NoteDto {
  id: string
  text: string
  /** `null` for a general note. An archived area keeps its notes. */
  areaId: string | null
  /** ISO timestamp. */
  createdAt: string
  /** ISO timestamp, `null` while open. */
  doneAt: string | null
}

/** Body of POST /v1/notes/create; `text` 1–200. An area that is not an active one of the user: 404 `notes.notFound`. */
export interface NoteCreateRequest {
  text: string
  areaId?: string
}

/** Body of PUT /v1/notes/update/:id; every key is optional. `areaId: null` makes it general; `done` sets or clears `doneAt`. */
export interface NoteUpdateRequest {
  text?: string
  areaId?: string | null
  done?: boolean
}

/**
 * Body of POST /v1/notes/to-task/:id, answered by the new `TaskDto` (this week's); the note is ticked off with it.
 * `areaId` overrides the note's area; a general note needs it (422 `notes.areaRequired`). A note already ticked off: 404.
 */
export interface NoteToTaskRequest {
  areaId?: string
}
