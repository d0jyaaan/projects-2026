import base64
import binascii
import json
import os
import re
import threading
import time
import uuid
from datetime import datetime
from pathlib import Path
from typing import Literal

import anthropic
from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, ValidationError

from auth import check_app_key, get_current_user
from billing import router as billing_router
from db import User, get_session, init_db, next_period_reset, now_utc

FREE_GRADES_PER_MONTH = int(os.environ.get("FREE_GRADES_PER_MONTH", "3"))

MODEL = "claude-sonnet-5"
EFFORT = "low"
OCR_MAX_TOKENS = 4000
GRADE_MAX_TOKENS = 16000

# Cemerlang gate (Format_Output_Pemarkahan.md). Computed here, not by the
# model, so the score always matches the error list. Cemerlang needs zero
# language errors AND "luas" vocabulary.
CEMERLANG_MAX_ERRORS = 0      # <= this many (and "luas" vocab) -> no cap
HEAVY_ERROR_THRESHOLD = 4     # >= this many -> heavy cap
LIGHT_CAP = 0.8               # "umum" vocab, or 1-3 errors
HEAVY_CAP = 0.6               # 4+ errors
BAND_CEMERLANG = 0.90
BAND_SEDERHANA = 0.7286

# Reads ANTHROPIC_API_KEY from the environment.
client = anthropic.Anthropic()

app = FastAPI(title="SPM Bahasa Melayu Essay Grading API")
app.include_router(billing_router)


@app.on_event("startup")
def _on_startup() -> None:
    init_db()


SPECS_DIR = Path(__file__).parent / "specs"


def _read_text(name: str) -> str:
    return (SPECS_DIR / name).read_text(encoding="utf-8")


def _read_json(name: str) -> dict:
    return json.loads(_read_text(name))


def _read_text_optional(name: str) -> str | None:
    path = SPECS_DIR / name
    return path.read_text(encoding="utf-8") if path.exists() else None


def _read_docx_optional(name: str) -> str | None:
    path = SPECS_DIR / name
    if not path.exists():
        return None
    import docx  # only needed once a rubric .docx is actually present

    document = docx.Document(str(path))
    return "\n".join(p.text for p in document.paragraphs)


# output_config.format's json_schema doesn't support numeric/string/array
# length constraints (minLength, maxLength, minimum, maximum, minItems,
# maxItems) -- strip them so the request can't be rejected for using them.
# The same guidance already lives in each field's description text.
_UNSUPPORTED_SCHEMA_KEYS = {
    "minLength",
    "maxLength",
    "minimum",
    "maximum",
    "multipleOf",
    "minItems",
    "maxItems",
}


def _sanitize_schema(node):
    if isinstance(node, dict):
        return {
            k: _sanitize_schema(v)
            for k, v in node.items()
            if k not in _UNSUPPORTED_SCHEMA_KEYS
        }
    if isinstance(node, list):
        return [_sanitize_schema(v) for v in node]
    return node


OCR_SPEC = _read_text("Format_Output_OCR.md")
OCR_SCHEMA = _sanitize_schema(_read_json("ocr_schema.json"))
OCR_SOALAN_SPEC = _read_text("Format_Output_OCR_Soalan.md")
OCR_SOALAN_SCHEMA = _sanitize_schema(_read_json("ocr_soalan_schema.json"))
GRADING_SPEC = _read_text("Format_Output_Pemarkahan.md")
GRADING_SCHEMA = _sanitize_schema(_read_json("pemarkahan_schema.json"))

# English (1119/2 Paper 2) grading -- 3 parts, each with its own
# independent spec + schema (no shared content with the BM pipeline
# above). "A"/"B"/"C" match the section values the app's subject/section
# picker already sends.
ENGLISH_PART_SPECS = {
    "A": _read_text("Essay_Scoring_Output_Format_English_Part1.md"),
    "B": _read_text("Essay_Scoring_Output_Format_English_Part2.md"),
    "C": _read_text("Essay_Scoring_Output_Format_English_Part3.md"),
}
ENGLISH_PART_SCHEMAS = {
    "A": _sanitize_schema(_read_json("essay_scoring_schema_english_part1.json")),
    "B": _sanitize_schema(_read_json("essay_scoring_schema_english_part2.json")),
    "C": _sanitize_schema(_read_json("essay_scoring_schema_english_part3.json")),
}
ENGLISH_PART_ROLES = {
    "A": (
        "You are grading a Part 1 (Short Communicative Message) response "
        "from SPM 1119/2 Paper 2, given as plain text. Follow the "
        "specification below strictly.\n\n"
    ),
    "B": (
        "You are grading a Part 2 (Guided Writing) essay from SPM 1119/2 "
        "Paper 2, given as plain text. Follow the specification below "
        "strictly.\n\n"
    ),
    "C": (
        "You are grading a Part 3 (Extended Writing) response from SPM "
        "1119/2 Paper 2, given as plain text. Follow the specification "
        "below strictly.\n\n"
    ),
}
ENGLISH_SYSTEM = {
    section: [{"type": "text", "text": ENGLISH_PART_ROLES[section] + ENGLISH_PART_SPECS[section]}]
    for section in ("A", "B", "C")
}

# Optional calibration material -- not included in the initial spec drop.
# Grading still runs without them; drop the files into specs/ and restart
# to pick them up, no code changes needed.
RUBRIK_TEXT = _read_docx_optional("Rubrik_Permakahan.docx")
CHECKLIST = _read_text_optional("Semakan_Kesalahan_Bahasa_Ringkas.md")

OCR_ROLE = (
    "You are transcribing a photographed handwritten Bahasa Melayu essay "
    "into plain text. Follow the specification below strictly.\n\n"
)
OCR_SOALAN_ROLE = (
    "You are extracting the full content of a photographed SPM exam "
    "question. Follow the specification below strictly.\n\n"
)
GRADING_ROLE = (
    "You are grading a Bahasa Melayu SPM 1103/1 Kertas 1 essay, given as "
    "plain text. Follow the specification below strictly.\n\n"
)

OCR_SYSTEM = [
    {
        "type": "text",
        "text": OCR_ROLE + OCR_SPEC,
    }
]

OCR_SOALAN_SYSTEM = [
    {
        "type": "text",
        "text": OCR_SOALAN_ROLE + OCR_SOALAN_SPEC,
    }
]


def _build_grading_system() -> list[dict]:
    blocks = [
        {
            "type": "text",
            "text": GRADING_ROLE + GRADING_SPEC,
        }
    ]
    if RUBRIK_TEXT:
        blocks.append(
            {
                "type": "text",
                "text": "=== Rubrik_Permakahan.docx ===\n" + RUBRIK_TEXT,
            }
        )
    if CHECKLIST:
        blocks.append(
            {
                "type": "text",
                "text": "=== Semakan_Kesalahan_Bahasa_Ringkas.md ===\n" + CHECKLIST,
            }
        )
    return blocks


GRADING_SYSTEM = _build_grading_system()


def _load_error_dictionary() -> list[dict]:
    """The 222-entry senarai_kesalahan_tatabahasa.json, flattened. Never
    sent to the model in full (per Format_Output_Pemarkahan.md Section 6)
    -- used only for the local exact-string prefilter below."""
    path = SPECS_DIR / "senarai_kesalahan_tatabahasa.json"
    if not path.exists():
        return []
    raw = json.loads(path.read_text(encoding="utf-8"))
    entries: list[dict] = []
    for category, value in raw.items():
        if isinstance(value, list):
            for entry in value:
                entries.append({**entry, "kategori": category})
        elif isinstance(value, dict):
            for subcategory, sub_entries in value.items():
                for entry in sub_entries:
                    entries.append({**entry, "kategori": f"{category}.{subcategory}"})
    return entries


ERROR_DICTIONARY = _load_error_dictionary()
_ERROR_DICTIONARY_PATTERNS = [
    (entry, re.compile(r"\b" + re.escape(entry["kesalahan"]) + r"\b", re.IGNORECASE))
    for entry in ERROR_DICTIONARY
]


def _prefilter_known_errors(essay_text: str) -> list[dict]:
    """Free, certain catches: exact-string hits against the error
    dictionary, found BEFORE the essay is sent to the model. Only actual
    hits for this essay (usually a handful, if any) get added to the
    grading prompt -- the full 222-entry file is never sent. Hits are
    injected into the prompt (not merged into the model's JSON after the
    fact) so bilangan_kesalahan_bahasa/gerbang_cemerlang/markah_akhir
    stay internally consistent with the final kesalahan_ejaan array."""
    hits: list[dict] = []
    seen: set[str] = set()
    for entry, pattern in _ERROR_DICTIONARY_PATTERNS:
        if entry["kesalahan"] in seen:
            continue
        if pattern.search(essay_text):
            hits.append(entry)
            seen.add(entry["kesalahan"])
    return hits


# --- Request / response models -------------------------------------------


class OcrRequest(BaseModel):
    photoUris: list[str] = Field(default_factory=list)
    kind: Literal["essay", "soalan"] = "essay"


class OcrResponse(BaseModel):
    teks_transkripsi: str
    bilangan_perkataan: int


class SoalanOcrResponse(BaseModel):
    teks_soalan: str


class GradeRequest(BaseModel):
    question: str
    essay: str
    # Optional so the request shape stays backward-compatible; defaults to
    # the original BM-only behavior when omitted. "section" is required
    # (and only meaningful) for English -- it picks which of the 3
    # independent English part schemas to grade against ("A" = Part 1
    # Short Communicative Message, "B" = Part 2 Guided Writing, "C" =
    # Part 3 Extended Writing). BM doesn't take a section here; its
    # bahagian is inferred by the model from the question itself.
    subject: Literal["bm", "english"] = "bm"
    section: Literal["A", "B", "C"] | None = None


class BolehDitambahBaik(BaseModel):
    fokus: str
    cadangan: str


class KriteriaSkor(BaseModel):
    markah: int
    markah_penuh: int
    kekuatan: list[str]
    boleh_ditambah_baik: list[BolehDitambahBaik]


class Kriteria(BaseModel):
    isi_kandungan: KriteriaSkor
    bahasa: KriteriaSkor
    gaya_penulisan: KriteriaSkor
    format_struktur: KriteriaSkor


class IsiWajibDipenuhi(BaseModel):
    isi: str
    dipenuhi: bool
    nota: str


class GerbangCemerlang(BaseModel):
    bilangan_kesalahan_bahasa: int
    tahap_kosa_kata: Literal["luas", "umum"]
    layak_cemerlang: bool
    had_markah_peratus: float | None
    penerangan: str


class Pemarkahan(BaseModel):
    kriteria: Kriteria
    isi_wajib_dipenuhi: list[IsiWajibDipenuhi]
    gerbang_cemerlang: GerbangCemerlang
    jumlah_kriteria: int
    jumlah_kriteria_penuh: int
    markah_berskala: int
    markah_akhir: int
    markah_penuh: int
    band_prestasi: Literal["Cemerlang", "Sederhana", "Lemah"]


class Soalan(BaseModel):
    bahagian: Literal["A", "B"]
    nombor_soalan: int
    tajuk_ringkas: str
    tugasan_ringkas: str
    isi_wajib: list[str]
    bilangan_perkataan: int
    julat_perkataan_diperlukan: str


class KesalahanEjaan(BaseModel):
    kesalahan: str
    pembetulan: str
    kategori: str | None = None
    konteks: str
    penerangan_ringkas: str


class KesalahanStruktur(BaseModel):
    jenis: str
    lokasi: str
    konteks: str
    penerangan: str
    cadangan: str


class KosaKataCadangan(BaseModel):
    asal: str
    cadangan: str
    konteks: str


class PeribahasaCadangan(BaseModel):
    konteks: str
    cadangan: str
    penerangan: str


class IdeaTambahan(BaseModel):
    jenis: Literal[
        "isi_hujah_tambahan",
        "peribahasa_ungkapan",
        "fakta_data",
        "kutipan_tokoh",
        "contoh_konkrit",
    ]
    cadangan: str
    kegunaan: str


class GradeResponse(BaseModel):
    soalan: Soalan
    pemarkahan: Pemarkahan
    kesalahan_ejaan: list[KesalahanEjaan]
    kesalahan_struktur: list[KesalahanStruktur]
    kosa_kata_cadangan: list[KosaKataCadangan]
    peribahasa_cadangan: list[PeribahasaCadangan]
    idea_tambahan: list[IdeaTambahan]
    langkah_seterusnya: list[str]
    contoh_penambahbaikan: "ContohPenambahbaikan | None" = None


class ContohPenambahbaikan(BaseModel):
    perenggan_asal: str
    perenggan_baharu: str
    apa_berubah: list[str]


GradeResponse.model_rebuild()


# --- English (1119/2 Paper 2) response models -------------------------------
# Independent of the BM models above -- no shared field names, no shared
# base classes with BM-specific meaning. CriterionScore/EnglishCriteria/
# EnglishScoring are identical across all 3 parts (Content/Communicative
# Achievement/Organisation/Language, 5 marks each, 20 total, no scaling
# or cap mechanic) so they're defined once and reused; only the
# `question` shape differs per part.


class AreaForImprovement(BaseModel):
    focus: str
    suggestion: str


class CriterionScore(BaseModel):
    score: int
    max_score: int
    strengths: list[str]
    areas_for_improvement: list[AreaForImprovement]


class EnglishCriteria(BaseModel):
    content: CriterionScore
    communicative_achievement: CriterionScore
    organisation: CriterionScore
    language: CriterionScore


class EnglishScoring(BaseModel):
    criteria: EnglishCriteria
    total_criteria_score: int
    total_criteria_max: int
    scaled_score: int
    final_score: int
    full_marks: int
    performance_band: Literal["Excellent", "Satisfactory", "Weak"]


class SpellingError(BaseModel):
    mistake: str
    correction: str
    context: str
    brief_explanation: str


class StructuralError(BaseModel):
    type: str
    location: str
    context: str
    explanation: str
    suggestion: str


class VocabularySuggestion(BaseModel):
    original: str
    suggestion: str
    context: str


class IdiomSuggestion(BaseModel):
    context: str
    idiom: str
    meaning: str
    usage_example: str


class AdditionalIdea(BaseModel):
    type: Literal["additional_argument", "fact_or_data", "notable_quote", "concrete_example"]
    suggestion: str
    usage: str


class QuestionPart1(BaseModel):
    section: Literal["Part 1"]
    question_number: Literal[1]
    short_title: str
    task_summary: str
    required_points: list[str]
    word_count: int
    required_word_range: str


class QuestionPart2(BaseModel):
    section: Literal["Part 2"]
    question_number: Literal[2]
    short_title: str
    task_summary: str
    required_points: list[str]
    word_count: int
    required_word_range: str


class QuestionPart3(BaseModel):
    section: Literal["Part 3"]
    question_number: Literal[3, 4, 5]
    genre: Literal["story", "report", "review"]
    short_title: str
    task_summary: str
    required_points: list[str]
    word_count: int
    required_word_range: str


class GradeResponseEnglishPart1(BaseModel):
    question: QuestionPart1
    scoring: EnglishScoring
    spelling_errors: list[SpellingError]
    structural_errors: list[StructuralError]
    vocabulary_suggestions: list[VocabularySuggestion]
    idiom_suggestions: list[IdiomSuggestion]
    additional_ideas: list[AdditionalIdea]
    next_steps: list[str]


class GradeResponseEnglishPart2(BaseModel):
    question: QuestionPart2
    scoring: EnglishScoring
    spelling_errors: list[SpellingError]
    structural_errors: list[StructuralError]
    vocabulary_suggestions: list[VocabularySuggestion]
    idiom_suggestions: list[IdiomSuggestion]
    additional_ideas: list[AdditionalIdea]
    next_steps: list[str]


class GradeResponseEnglishPart3(BaseModel):
    question: QuestionPart3
    scoring: EnglishScoring
    spelling_errors: list[SpellingError]
    structural_errors: list[StructuralError]
    vocabulary_suggestions: list[VocabularySuggestion]
    idiom_suggestions: list[IdiomSuggestion]
    additional_ideas: list[AdditionalIdea]
    next_steps: list[str]


GradeResponseEnglish = GradeResponseEnglishPart1 | GradeResponseEnglishPart2 | GradeResponseEnglishPart3

ENGLISH_RESPONSE_MODELS: dict[str, type[BaseModel]] = {
    "A": GradeResponseEnglishPart1,
    "B": GradeResponseEnglishPart2,
    "C": GradeResponseEnglishPart3,
}


# --- Helpers ---------------------------------------------------------------


def _check_and_increment_usage(user: User) -> None:
    """Resets the caller's monthly counter if its period has elapsed, then
    either rejects the request (free tier, limit reached) or records the
    grade. Counts at submission time, not completion, since that's when
    the underlying Anthropic API cost is incurred."""
    now = now_utc()
    with get_session() as session:
        db_user = session.get(User, user.id)
        if db_user is None:
            raise HTTPException(status_code=401, detail="User not found")

        if now >= db_user.period_reset_at:
            db_user.grades_used_this_period = 0
            db_user.period_reset_at = next_period_reset(now)

        if (
            db_user.subscription_status != "active"
            and db_user.grades_used_this_period >= FREE_GRADES_PER_MONTH
        ):
            session.add(db_user)
            session.commit()
            raise HTTPException(
                status_code=402,
                detail=(
                    f"Free limit of {FREE_GRADES_PER_MONTH} graded essays this "
                    "month reached. Upgrade to keep grading."
                ),
            )

        db_user.grades_used_this_period += 1
        session.add(db_user)
        session.commit()


def _image_media_type(raw_uri: str) -> tuple[str, str]:
    """Strip an optional data: URI prefix and detect the image media type."""
    b64_data = raw_uri
    if b64_data.startswith("data:"):
        header, _, b64_data = b64_data.partition(",")
        declared = header[5:].split(";")[0]
        if declared:
            return declared, b64_data

    try:
        raw = base64.b64decode(b64_data[:24] + "===", validate=False)
    except (binascii.Error, ValueError):
        raw = b""

    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", b64_data
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", b64_data
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp", b64_data
    if raw.startswith(b"GIF87a") or raw.startswith(b"GIF89a"):
        return "image/gif", b64_data
    return "image/jpeg", b64_data


def _call_claude_for_json(
    *, system: list[dict], messages: list[dict], schema: dict, max_tokens: int
) -> dict:
    # Cache the static system prompt (spec + rubric + checklist, ~10k
    # tokens): repeat calls within 5 min read it at ~0.1x input price.
    # Prompts under the model's cacheable minimum are simply not cached.
    system = [*system[:-1], {**system[-1], "cache_control": {"type": "ephemeral"}}]
    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=max_tokens,
            system=system,
            messages=messages,
            output_config={
                "format": {"type": "json_schema", "schema": schema},
                "effort": EFFORT,
            },
        )
    except anthropic.APIStatusError as e:
        raise HTTPException(status_code=502, detail=f"Model error: {e.message}") from e
    except anthropic.APIConnectionError as e:
        raise HTTPException(
            status_code=502, detail="Could not reach the grading model"
        ) from e

    if response.stop_reason == "refusal":
        raise HTTPException(
            status_code=502, detail="Request was declined by the model"
        )

    text_block = next((b for b in response.content if b.type == "text"), None)
    if text_block is None:
        raise HTTPException(status_code=502, detail="Model returned no text output")

    try:
        return json.loads(text_block.text)
    except json.JSONDecodeError as e:
        raise HTTPException(
            status_code=502, detail=f"Model returned invalid JSON: {e}"
        ) from e


# --- Routes ------------------------------------------------------------


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


class MeResponse(BaseModel):
    email: str
    subscription_status: str
    grades_used_this_period: int
    free_limit: int
    period_reset_at: datetime


@app.get("/me")
def me(
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
    user: User = Depends(get_current_user),
) -> MeResponse:
    check_app_key(x_app_key)
    return MeResponse(
        email=user.email,
        subscription_status=user.subscription_status,
        grades_used_this_period=user.grades_used_this_period,
        free_limit=FREE_GRADES_PER_MONTH,
        period_reset_at=user.period_reset_at,
    )


@app.post("/ocr")
def ocr(
    payload: OcrRequest,
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
) -> OcrResponse | SoalanOcrResponse:
    check_app_key(x_app_key)

    if not payload.photoUris:
        raise HTTPException(status_code=400, detail="No photos provided")

    content: list[dict] = []
    multi_page = len(payload.photoUris) > 1
    for i, uri in enumerate(payload.photoUris, start=1):
        media_type, data = _image_media_type(uri)
        if multi_page:
            content.append({"type": "text", "text": f"Halaman {i}:"})
        content.append(
            {
                "type": "image",
                "source": {"type": "base64", "media_type": media_type, "data": data},
            }
        )

    if payload.kind == "soalan":
        content.append({"type": "text", "text": "Extract this exam question."})
        data = _call_claude_for_json(
            system=OCR_SOALAN_SYSTEM,
            messages=[{"role": "user", "content": content}],
            schema=OCR_SOALAN_SCHEMA,
            max_tokens=OCR_MAX_TOKENS,
        )
        try:
            return SoalanOcrResponse.model_validate(data)
        except ValidationError as e:
            raise HTTPException(
                status_code=502, detail=f"Model returned invalid OCR JSON: {e}"
            ) from e

    content.append({"type": "text", "text": "Transcribe this essay."})
    data = _call_claude_for_json(
        system=OCR_SYSTEM,
        messages=[{"role": "user", "content": content}],
        schema=OCR_SCHEMA,
        max_tokens=OCR_MAX_TOKENS,
    )
    try:
        return OcrResponse.model_validate(data)
    except ValidationError as e:
        raise HTTPException(
            status_code=502, detail=f"Model returned invalid OCR JSON: {e}"
        ) from e


@app.post("/grade")
def grade(
    payload: GradeRequest,
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
    user: User = Depends(get_current_user),
) -> GradeResponse | GradeResponseEnglish:
    check_app_key(x_app_key)

    question = payload.question.strip()
    essay = payload.essay.strip()
    if not question or not essay:
        raise HTTPException(
            status_code=400, detail="Both question and essay text are required"
        )

    if payload.subject == "english":
        return _grade_english(question, essay, payload.section)
    return _grade_bm(question, essay)


def _count_words(text: str) -> int:
    return len(text.split())


def _gerbang_cemerlang(errors: list[dict], tahap_kosa_kata: str) -> dict:
    # Same mistake repeated counts once, as an examiner would.
    n = len({(e["kesalahan"].strip().lower(), e["pembetulan"].strip().lower()) for e in errors})
    caps = []
    if tahap_kosa_kata != "luas":
        caps.append(LIGHT_CAP)
    if n >= HEAVY_ERROR_THRESHOLD:
        caps.append(HEAVY_CAP)
    elif n > CEMERLANG_MAX_ERRORS:
        caps.append(LIGHT_CAP)
    cap = min(caps) if caps else None
    if cap is None:
        penerangan = f"{n} kesalahan bahasa dan kosa kata luas; layak Cemerlang."
    else:
        penerangan = (
            f"{n} kesalahan bahasa dan kosa kata {tahap_kosa_kata}; "
            f"markah dihadkan pada {round(cap * 100)}%."
        )
    return {
        "bilangan_kesalahan_bahasa": n,
        "tahap_kosa_kata": tahap_kosa_kata,
        "layak_cemerlang": cap is None,
        "had_markah_peratus": cap,
        "penerangan": penerangan,
    }


def _assemble_bm(data: dict, word_count: int) -> dict:
    """Turn the model's judgement into the app's GradeResponse shape. All
    arithmetic (totals, scaling, cap, band) happens here so it is exact."""
    soalan = {**data["soalan"], "bilangan_perkataan": word_count}
    markah_penuh = 30 if soalan["bahagian"] == "A" else 70

    kriteria = {}
    for key, k in data["kriteria"].items():
        kriteria[key] = {
            "markah": max(0, min(10, int(k["markah"]))),
            "markah_penuh": 10,
            "kekuatan": k["kekuatan"],
            "boleh_ditambah_baik": k["boleh_ditambah_baik"],
        }
    jumlah = sum(k["markah"] for k in kriteria.values())
    berskala = round(jumlah / 40 * markah_penuh)

    gerbang = _gerbang_cemerlang(data["kesalahan_ejaan"], data["tahap_kosa_kata"])
    cap = gerbang["had_markah_peratus"]
    akhir = min(berskala, int(cap * markah_penuh)) if cap is not None else berskala
    frac = akhir / markah_penuh
    if frac >= BAND_CEMERLANG and gerbang["layak_cemerlang"]:
        band = "Cemerlang"
    elif frac >= BAND_SEDERHANA:
        band = "Sederhana"
    else:
        band = "Lemah"

    return {
        "soalan": soalan,
        "pemarkahan": {
            "kriteria": kriteria,
            "isi_wajib_dipenuhi": data["isi_wajib_dipenuhi"],
            "gerbang_cemerlang": gerbang,
            "jumlah_kriteria": jumlah,
            "jumlah_kriteria_penuh": 40,
            "markah_berskala": berskala,
            "markah_akhir": akhir,
            "markah_penuh": markah_penuh,
            "band_prestasi": band,
        },
        "kesalahan_ejaan": data["kesalahan_ejaan"],
        "kesalahan_struktur": data["kesalahan_struktur"],
        "kosa_kata_cadangan": data["kosa_kata_cadangan"],
        "peribahasa_cadangan": data["peribahasa_cadangan"],
        "idea_tambahan": data["idea_tambahan"],
        "langkah_seterusnya": data["langkah_seterusnya"],
        "contoh_penambahbaikan": data["contoh_penambahbaikan"],
    }


def _grade_bm(question: str, essay: str) -> GradeResponse:
    word_count = _count_words(essay)
    user_content = (
        f"Soalan peperiksaan:\n{question}\n\n"
        f"Esei pelajar ({word_count} patah perkataan, dikira oleh sistem):\n{essay}"
    )

    known_errors = _prefilter_known_errors(essay)
    if known_errors:
        hints = "\n".join(
            f'- "{e["kesalahan"]}" -> "{e["pembetulan"]}" ({e["sebab"]})'
            for e in known_errors
        )
        user_content += (
            "\n\nDictionary pre-check candidates (exact string matches). "
            "Include the genuine ones in kesalahan_ejaan; drop false positives:\n"
            + hints
        )

    data = _call_claude_for_json(
        system=GRADING_SYSTEM,
        messages=[{"role": "user", "content": user_content}],
        schema=GRADING_SCHEMA,
        max_tokens=GRADE_MAX_TOKENS,
    )
    try:
        return GradeResponse.model_validate(_assemble_bm(data, word_count))
    except (ValidationError, KeyError, TypeError, ValueError) as e:
        raise HTTPException(
            status_code=502, detail=f"Model returned invalid grading JSON: {e}"
        ) from e


def _grade_english(question: str, essay: str, section: str | None) -> GradeResponseEnglish:
    if section not in ("A", "B", "C"):
        raise HTTPException(
            status_code=400,
            detail="A valid section ('A', 'B', or 'C') is required for English grading",
        )

    user_content = f"Exam question:\n{question}\n\nStudent's response:\n{essay}"

    data = _call_claude_for_json(
        system=ENGLISH_SYSTEM[section],
        messages=[{"role": "user", "content": user_content}],
        schema=ENGLISH_PART_SCHEMAS[section],
        max_tokens=GRADE_MAX_TOKENS,
    )
    response_model = ENGLISH_RESPONSE_MODELS[section]
    try:
        return response_model.model_validate(data)
    except ValidationError as e:
        raise HTTPException(
            status_code=502, detail=f"Model returned invalid grading JSON: {e}"
        ) from e


# --- Async grading jobs -----------------------------------------------------
#
# Grading a full essay can take a couple of minutes. Rather than holding the
# client's HTTP connection open the whole time (which dies the moment the
# app is backgrounded/killed or the network hiccups), /grade/start kicks the
# same grading work off in a background task and hands back a job_id right
# away; the client polls /grade/status/{job_id} independently -- from
# anywhere, at any time, even after fully restarting.

_JOB_TTL_SECONDS = 24 * 60 * 60

_jobs_lock = threading.Lock()
_jobs: dict[str, dict] = {}


class GradeJobStartResponse(BaseModel):
    job_id: str
    status: Literal["pending"] = "pending"


class GradeJobStatusResponse(BaseModel):
    status: Literal["pending", "done", "error"]
    result: GradeResponse | GradeResponseEnglish | None = None
    error: str | None = None


def _prune_stale_jobs() -> None:
    cutoff = time.time() - _JOB_TTL_SECONDS
    for job_id in [jid for jid, job in _jobs.items() if job["created_at"] < cutoff]:
        del _jobs[job_id]


def _run_grade_job(job_id: str, payload: GradeRequest) -> None:
    try:
        if payload.subject == "english":
            result = _grade_english(payload.question.strip(), payload.essay.strip(), payload.section)
        else:
            result = _grade_bm(payload.question.strip(), payload.essay.strip())
        with _jobs_lock:
            _jobs[job_id]["status"] = "done"
            _jobs[job_id]["result"] = result
    except HTTPException as e:
        with _jobs_lock:
            _jobs[job_id]["status"] = "error"
            _jobs[job_id]["error"] = str(e.detail)
    except Exception:
        with _jobs_lock:
            _jobs[job_id]["status"] = "error"
            _jobs[job_id]["error"] = "Unexpected error during grading"


@app.post("/grade/start", status_code=202)
def grade_start(
    payload: GradeRequest,
    background_tasks: BackgroundTasks,
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
    user: User = Depends(get_current_user),
) -> GradeJobStartResponse:
    check_app_key(x_app_key)

    question = payload.question.strip()
    essay = payload.essay.strip()
    if not question or not essay:
        raise HTTPException(
            status_code=400, detail="Both question and essay text are required"
        )
    if payload.subject == "english" and payload.section not in ("A", "B", "C"):
        raise HTTPException(
            status_code=400,
            detail="A valid section ('A', 'B', or 'C') is required for English grading",
        )

    _check_and_increment_usage(user)

    job_id = uuid.uuid4().hex
    with _jobs_lock:
        _prune_stale_jobs()
        _jobs[job_id] = {
            "status": "pending",
            "result": None,
            "error": None,
            "created_at": time.time(),
        }

    background_tasks.add_task(_run_grade_job, job_id, payload)
    return GradeJobStartResponse(job_id=job_id)


@app.get("/grade/status/{job_id}")
def grade_status(
    job_id: str,
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
    user: User = Depends(get_current_user),
) -> GradeJobStatusResponse:
    check_app_key(x_app_key)

    with _jobs_lock:
        job = _jobs.get(job_id)

    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")

    return GradeJobStatusResponse(status=job["status"], result=job["result"], error=job["error"])
