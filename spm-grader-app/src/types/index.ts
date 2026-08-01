export type InputMode = "text" | "camera";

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
