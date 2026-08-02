import base64
import binascii
import json
import os
import re
import secrets
from pathlib import Path
from typing import Literal

import anthropic
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, ValidationError

MODEL = "claude-sonnet-5"
EFFORT = "medium"
OCR_MAX_TOKENS = 4000
GRADE_MAX_TOKENS = 16000

APP_SHARED_SECRET = os.environ["APP_SHARED_SECRET"]

# Reads ANTHROPIC_API_KEY from the environment.
client = anthropic.Anthropic()

app = FastAPI(title="SPM Bahasa Melayu Essay Grading API")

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
        "cache_control": {"type": "ephemeral"},
    }
]

OCR_SOALAN_SYSTEM = [
    {
        "type": "text",
        "text": OCR_SOALAN_ROLE + OCR_SOALAN_SPEC,
        "cache_control": {"type": "ephemeral"},
    }
]


def _build_grading_system() -> list[dict]:
    blocks = [
        {
            "type": "text",
            "text": GRADING_ROLE + GRADING_SPEC,
            "cache_control": {"type": "ephemeral"},
        }
    ]
    if RUBRIK_TEXT:
        blocks.append(
            {
                "type": "text",
                "text": "=== Rubrik_Permakahan.docx ===\n" + RUBRIK_TEXT,
                "cache_control": {"type": "ephemeral"},
            }
        )
    if CHECKLIST:
        blocks.append(
            {
                "type": "text",
                "text": "=== Semakan_Kesalahan_Bahasa_Ringkas.md ===\n" + CHECKLIST,
                "cache_control": {"type": "ephemeral"},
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


class KawasanTidakPasti(BaseModel):
    petikan_anggaran: str
    sebab: str


class OcrResponse(BaseModel):
    teks_transkripsi: str
    bilangan_perkataan: int
    kawasan_tidak_pasti: list[KawasanTidakPasti]


class SoalanOcrResponse(BaseModel):
    teks_soalan: str
    kawasan_tidak_pasti: list[KawasanTidakPasti]


class GradeRequest(BaseModel):
    question: str
    essay: str


class KriteriaSkor(BaseModel):
    markah: int
    markah_penuh: int
    kekuatan: str
    boleh_ditambah_baik: list[str]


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
    tugasan_ringkas: str
    isi_wajib: list[str]
    bilangan_perkataan: int
    julat_perkataan_diperlukan: str


class KesalahanEjaan(BaseModel):
    kesalahan: str
    pembetulan: str
    konteks: str
    penerangan_ringkas: str


class KesalahanStruktur(BaseModel):
    jenis: str
    lokasi: str
    penerangan: str
    cadangan: str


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
    idea_tambahan: list[IdeaTambahan]
    langkah_seterusnya: list[str]


# --- Helpers ---------------------------------------------------------------


def _check_auth(x_app_key: str | None) -> None:
    if x_app_key is None or not secrets.compare_digest(x_app_key, APP_SHARED_SECRET):
        raise HTTPException(status_code=401, detail="Invalid or missing X-App-Key")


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


@app.post("/ocr")
def ocr(
    payload: OcrRequest,
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
) -> OcrResponse | SoalanOcrResponse:
    _check_auth(x_app_key)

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


@app.post("/grade", response_model=GradeResponse)
def grade(
    payload: GradeRequest,
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
) -> GradeResponse:
    _check_auth(x_app_key)

    question = payload.question.strip()
    essay = payload.essay.strip()
    if not question or not essay:
        raise HTTPException(
            status_code=400, detail="Both question and essay text are required"
        )

    user_content = f"Soalan peperiksaan:\n{question}\n\nEsei pelajar:\n{essay}"

    known_errors = _prefilter_known_errors(essay)
    if known_errors:
        hints = "\n".join(
            f'- "{e["kesalahan"]}" -> "{e["pembetulan"]}" ({e["sebab"]})'
            for e in known_errors
        )
        user_content += (
            "\n\nAutomated dictionary pre-check found these candidate mistakes "
            "in the essay text (exact string match against a known-error list). "
            "Verify each is a genuine mistake in this context (not a coincidental "
            "substring match) and include the genuine ones in kesalahan_ejaan "
            "with a short explanation. Don't include any that turn out to be "
            "false positives:\n" + hints
        )

    data = _call_claude_for_json(
        system=GRADING_SYSTEM,
        messages=[{"role": "user", "content": user_content}],
        schema=GRADING_SCHEMA,
        max_tokens=GRADE_MAX_TOKENS,
    )
    try:
        return GradeResponse.model_validate(data)
    except ValidationError as e:
        raise HTTPException(
            status_code=502, detail=f"Model returned invalid grading JSON: {e}"
        ) from e
