import base64
import binascii
import json
import os
import secrets
from typing import Literal

import anthropic
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, ValidationError

MODEL = "claude-sonnet-5"
MAX_TOKENS = 8000
EFFORT = "medium"

APP_SHARED_SECRET = os.environ["APP_SHARED_SECRET"]

# Reads ANTHROPIC_API_KEY from the environment.
client = anthropic.Anthropic()

app = FastAPI(title="SPM Bahasa Melayu Essay Grading API")


class SubmissionContent(BaseModel):
    mode: Literal["text", "camera"]
    text: str = ""
    photoUris: list[str] = Field(default_factory=list)


class GradeRequest(BaseModel):
    question: SubmissionContent
    essay: SubmissionContent


class Breakdown(BaseModel):
    isi: float
    bahasa: float
    gayaBahasa: float
    format: float


class GradeResponse(BaseModel):
    scoreOutOf: float
    breakdown: Breakdown
    strengths: list[str]
    weaknesses: list[str]
    suggestions: list[str]


GRADING_SCHEMA = {
    "type": "object",
    "properties": {
        "scoreOutOf": {"type": "number"},
        "breakdown": {
            "type": "object",
            "properties": {
                "isi": {"type": "number"},
                "bahasa": {"type": "number"},
                "gayaBahasa": {"type": "number"},
                "format": {"type": "number"},
            },
            "required": ["isi", "bahasa", "gayaBahasa", "format"],
            "additionalProperties": False,
        },
        "strengths": {"type": "array", "items": {"type": "string"}},
        "weaknesses": {"type": "array", "items": {"type": "string"}},
        "suggestions": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["scoreOutOf", "breakdown", "strengths", "weaknesses", "suggestions"],
    "additionalProperties": False,
}

SYSTEM_PROMPT = """\
Anda ialah seorang pemeriksa karangan Bahasa Melayu SPM (Sijil Pelajaran Malaysia) \
yang berpengalaman, bertauliah dengan Lembaga Peperiksaan Malaysia.

Anda akan diberikan soalan peperiksaan dan esei/karangan seorang pelajar (sama ada \
sebagai teks yang ditaip, atau sebagai gambar halaman tulisan tangan yang perlu anda \
baca dahulu). Nilai esei tersebut dengan mengaplikasikan skema pemarkahan karangan SPM \
Bahasa Melayu yang sebenar, merangkumi empat aspek berikut:

- Isi (kandungan): kerelevanan, kedalaman, dan perkembangan idea berbanding soalan \
yang diberikan.
- Bahasa: ketepatan tatabahasa, ejaan, tanda baca, dan kesesuaian kosa kata.
- Gaya bahasa: variasi ayat, penggunaan bahasa figuratif/peribahasa, dan keberkesanan \
penyampaian.
- Format: kesesuaian format karangan (contohnya karangan berformat seperti laporan, \
surat kiriman rasmi, ceramah, dsb., berbanding karangan tidak berformat) dan struktur \
perenggan (pengenalan, isi, penutup).

Berikan markah untuk setiap aspek dan jumlah markah keseluruhan mengikut skema SPM \
sebenar (karangan biasanya dinilai daripada jumlah 100 markah, dengan pecahan lazim \
sekitar isi 40, bahasa 30, gaya bahasa 20, format 10 -- laraskan mengikut jenis soalan \
jika perlu). Sertakan kekuatan (strengths), kelemahan (weaknesses), dan cadangan \
penambahbaikan (suggestions) yang khusus dan boleh ditindaki, dalam Bahasa Melayu.

Jika esei diberikan sebagai gambar, baca tulisan tangan dengan teliti sebelum menilai. \
Jika terdapat berbilang halaman, anggap ia sebagai satu esei yang berterusan mengikut \
susunan halaman yang diberikan.

Balas HANYA dengan JSON yang mematuhi skema yang diberikan. Jangan sertakan sebarang \
teks, penjelasan, atau format markdown di luar JSON tersebut.
"""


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


def _submission_to_blocks(label: str, submission: SubmissionContent) -> list[dict]:
    blocks: list[dict] = [{"type": "text", "text": f"{label}:"}]

    if submission.mode == "text":
        blocks.append({"type": "text", "text": submission.text.strip() or "(kosong)"})
        return blocks

    if not submission.photoUris:
        blocks.append({"type": "text", "text": "(tiada gambar dimuat naik)"})
        return blocks

    for i, uri in enumerate(submission.photoUris, start=1):
        media_type, data = _image_media_type(uri)
        blocks.append({"type": "text", "text": f"Halaman {i}:"})
        blocks.append(
            {
                "type": "image",
                "source": {"type": "base64", "media_type": media_type, "data": data},
            }
        )

    return blocks


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/grade", response_model=GradeResponse)
def grade(
    payload: GradeRequest,
    x_app_key: str | None = Header(default=None, alias="X-App-Key"),
) -> GradeResponse:
    if x_app_key is None or not secrets.compare_digest(x_app_key, APP_SHARED_SECRET):
        raise HTTPException(status_code=401, detail="Invalid or missing X-App-Key")

    content = [
        *_submission_to_blocks("Soalan peperiksaan (exam question)", payload.question),
        *_submission_to_blocks("Esei pelajar (student essay)", payload.essay),
    ]

    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=MAX_TOKENS,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": content}],
            output_config={
                "format": {"type": "json_schema", "schema": GRADING_SCHEMA},
                "effort": EFFORT,
            },
        )
    except anthropic.APIStatusError as e:
        raise HTTPException(
            status_code=502, detail=f"Grading model error: {e.message}"
        ) from e
    except anthropic.APIConnectionError as e:
        raise HTTPException(
            status_code=502, detail="Could not reach the grading model"
        ) from e

    if response.stop_reason == "refusal":
        raise HTTPException(
            status_code=502, detail="Grading request was declined by the model"
        )

    text_block = next((b for b in response.content if b.type == "text"), None)
    if text_block is None:
        raise HTTPException(status_code=502, detail="Model returned no text output")

    try:
        data = json.loads(text_block.text)
        return GradeResponse.model_validate(data)
    except (json.JSONDecodeError, ValidationError) as e:
        raise HTTPException(
            status_code=502, detail=f"Model returned invalid grading JSON: {e}"
        ) from e
