import { Subject } from "../types";

export const ESSAY_SUBJECTS: Subject[] = ["english", "bm"];
export const ESSAY_NAME: Record<Subject, string> = { english: "English", bm: "Bahasa Melayu" };

export interface EssaySection {
  value: string;
  label: string;
  desc: string;
}

/** Section names as printed on each paper. */
const SECTIONS: Record<Subject, EssaySection[]> = {
  bm: [
    { value: "A", label: "Bahagian A", desc: "Respons Terhad" },
    { value: "B", label: "Bahagian B", desc: "Respons Terbuka" },
  ],
  english: [
    { value: "A", label: "Section A", desc: "Short Communicative Message" },
    { value: "B", label: "Section B", desc: "Guided Writing" },
    { value: "C", label: "Section C", desc: "Extended Writing" },
  ],
};

export function sectionsFor(subject: Subject): EssaySection[] {
  return SECTIONS[subject];
}
