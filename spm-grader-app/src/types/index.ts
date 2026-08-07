export type InputMode = "text" | "camera";

/** Which exam subject an essay was graded for. BM and English don't share
 * a scoring scale or criteria set, so anything that breaks scores down by
 * criteria needs to know this; anything that's just "did you practice"
 * (essay count, streak, calendar) doesn't. */
export type Subject = "bm" | "english";

/**
 * A single piece of submitted content — either typed text,
 * or one or more captured photos (e.g. multiple pages of an essay).
 */
export interface SubmissionContent {
  mode: InputMode;
  text: string;       // used when mode === "text"
  photoUris: string[]; // used when mode === "camera", supports multi-page
}

export const emptySubmissionContent = (): SubmissionContent => ({
  mode: "text",
  text: "",
  photoUris: [],
});
