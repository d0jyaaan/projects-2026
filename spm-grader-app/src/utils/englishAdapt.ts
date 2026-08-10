import {
  GradingResultEnglish,
  KesalahanEjaan,
  KesalahanStruktur,
  BolehDitambahBaik,
  KosaKataCadangan,
  PeribahasaCadangan,
  IdeaTambahan,
  AreaForImprovementEnglish,
} from "../../services/gradingApi";

/** Adapts English grading result fields into the BM-shaped display
 * interfaces so the existing Results-screen components (HighlightedEssay,
 * KesalahanItem, StrukturItem, IdeaCard) can render English results without
 * modification. Display-layer only -- doesn't touch the independent
 * English/BM grading schemas or backend prompts. */

export function adaptSpellingErrors(result: GradingResultEnglish): KesalahanEjaan[] {
  return result.spelling_errors.map((e) => ({
    kesalahan: e.mistake,
    pembetulan: e.correction,
    konteks: e.context,
    penerangan_ringkas: e.brief_explanation,
  }));
}

export function adaptStructuralErrors(result: GradingResultEnglish): KesalahanStruktur[] {
  return result.structural_errors.map((e) => ({
    jenis: e.type,
    lokasi: e.location,
    konteks: e.context,
    penerangan: e.explanation,
    cadangan: e.suggestion,
  }));
}

export function adaptAreas(areas: AreaForImprovementEnglish[]): BolehDitambahBaik[] {
  return areas.map((a) => ({ fokus: a.focus, cadangan: a.suggestion }));
}

export function adaptVocabulary(result: GradingResultEnglish): KosaKataCadangan[] {
  return result.vocabulary_suggestions.map((v) => ({
    asal: v.original,
    cadangan: v.suggestion,
    konteks: v.context,
  }));
}

// PeribahasaCadangan only has room for one body string (`penerangan`) --
// the meaning and a worked usage example are folded into it together
// rather than adding an English-only field to the shared BM/English
// display shape.
export function adaptIdioms(result: GradingResultEnglish): PeribahasaCadangan[] {
  return result.idiom_suggestions.map((i) => ({
    konteks: i.context,
    cadangan: i.idiom,
    penerangan: `${i.meaning}\n\nExample: "${i.usage_example}"`,
  }));
}

const IDEA_TYPE_MAP: Record<string, IdeaTambahan["jenis"]> = {
  additional_argument: "isi_hujah_tambahan",
  fact_or_data: "fakta_data",
  notable_quote: "kutipan_tokoh",
  concrete_example: "contoh_konkrit",
};

export function adaptIdeas(result: GradingResultEnglish): IdeaTambahan[] {
  return result.additional_ideas.map((idea) => ({
    jenis: IDEA_TYPE_MAP[idea.type] ?? "isi_hujah_tambahan",
    cadangan: idea.suggestion,
    kegunaan: idea.usage,
  }));
}

export interface CriterionDisplay {
  label: string;
  kekuatan: string[];
  boleh_ditambah_baik: BolehDitambahBaik[];
  markah: number;
  markah_penuh: number;
}

/** The 4 English criteria (Content/Communicative Achievement/Organisation/
 * Language) reshaped into the same generic per-criterion display shape
 * ResultsScreen already builds for BM's 4 criteria. */
export function englishCriteriaDisplay(result: GradingResultEnglish): CriterionDisplay[] {
  const c = result.scoring.criteria;
  return [
    {
      label: "Content",
      kekuatan: c.content.strengths,
      boleh_ditambah_baik: adaptAreas(c.content.areas_for_improvement),
      markah: c.content.score,
      markah_penuh: c.content.max_score,
    },
    {
      label: "Communicative Achievement",
      kekuatan: c.communicative_achievement.strengths,
      boleh_ditambah_baik: adaptAreas(c.communicative_achievement.areas_for_improvement),
      markah: c.communicative_achievement.score,
      markah_penuh: c.communicative_achievement.max_score,
    },
    {
      label: "Organisation",
      kekuatan: c.organisation.strengths,
      boleh_ditambah_baik: adaptAreas(c.organisation.areas_for_improvement),
      markah: c.organisation.score,
      markah_penuh: c.organisation.max_score,
    },
    {
      label: "Language",
      kekuatan: c.language.strengths,
      boleh_ditambah_baik: adaptAreas(c.language.areas_for_improvement),
      markah: c.language.score,
      markah_penuh: c.language.max_score,
    },
  ];
}
