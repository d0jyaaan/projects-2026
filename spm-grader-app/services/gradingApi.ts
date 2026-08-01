import * as FileSystem from "expo-file-system";
import Constants from "expo-constants";
import { SubmissionContent } from "../src/types";

export interface GradingBreakdown {
  isi: number;
  bahasa: number;
  gayaBahasa: number;
  format: number;
}

export interface GradingResult {
  scoreOutOf: number;
  breakdown: GradingBreakdown;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
}

const { gradeEndpoint, appKey } = (Constants.expoConfig?.extra ?? {}) as {
  gradeEndpoint?: string;
  appKey?: string;
};

async function toBase64Content(content: SubmissionContent): Promise<SubmissionContent> {
  if (content.mode !== "camera" || content.photoUris.length === 0) {
    return content;
  }

  const base64Photos = await Promise.all(
    content.photoUris.map((uri) =>
      FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
    )
  );

  return { ...content, photoUris: base64Photos };
}

export async function gradeSubmission(
  question: SubmissionContent,
  essay: SubmissionContent
): Promise<GradingResult> {
  if (!gradeEndpoint || !appKey) {
    throw new Error(
      "Grading endpoint isn't configured. Set GRADE_ENDPOINT and APP_SHARED_SECRET " +
        "in your .env before starting the app (see .env.example)."
    );
  }

  const [questionPayload, essayPayload] = await Promise.all([
    toBase64Content(question),
    toBase64Content(essay),
  ]);

  const response = await fetch(gradeEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-App-Key": appKey,
    },
    body: JSON.stringify({ question: questionPayload, essay: essayPayload }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(`Grading request failed (${response.status}): ${errorBody}`);
  }

  return response.json();
}
