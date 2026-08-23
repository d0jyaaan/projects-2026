#!/usr/bin/env python3
"""
Crop individual numbered questions out of an exam question-paper PDF.

For each page:
  1. Detect repeating header/footer bands automatically (text blocks that
     appear at roughly the same vertical position across most pages, near
     the top or bottom margin) so they're excluded from every crop.
  2. Find question-number markers (blocks starting with "1.", "2.", ...).
  3. Crop from one marker to the next (or the footer/page bottom), render
     at 2x resolution, then trim any remaining near-white deadzone on all
     four sides.

Writes:
  <output_dir>/question_<N>.png   -- one image per question
  <output_dir>/questions.json     -- [{question_number, page, text, image_path}, ...]

The `text` field is the raw extracted text for each question -- pass this
to Claude directly for topic classification / mark-scheme matching rather
than re-reading the images, since it's already plain text and cheaper to
reason over than vision.
"""
import argparse
import json
import os
import re
from collections import defaultdict

import fitz
import numpy as np
from PIL import Image

NUM_REGEX = re.compile(r"^\d+\.$")


def detect_header_footer_bands(doc, sample_pages=8, margin_frac=0.15, y_tolerance=3):
    """Find text blocks that repeat at nearly the same y-position across
    multiple pages near the top or bottom of the page -- these are treated
    as running headers/footers and excluded from every crop.

    Returns (header_cutoff, footer_cutoff) in PDF points. Falls back to
    the full page (0, page_height) if nothing repeats, so a paper with no
    running header/footer is left untouched.
    """
    page_height = doc[0].rect.height
    top_zone = page_height * margin_frac
    bottom_zone = page_height * (1 - margin_frac)

    pages_to_check = list(range(min(sample_pages, len(doc))))
    band_counts = defaultdict(int)
    band_examples = {}

    for pno in pages_to_check:
        page = doc[pno]
        for b in page.get_text("blocks"):
            y0, y1, text = b[1], b[3], b[4].strip()
            if not text:
                continue
            if y0 <= top_zone or y1 >= bottom_zone:
                key = (round(y0 / y_tolerance), round(y1 / y_tolerance))
                band_counts[key] += 1
                band_examples[key] = (y0, y1)

    threshold = max(2, len(pages_to_check) - 1)
    header_cutoff = 0.0
    footer_cutoff = page_height

    for key, count in band_counts.items():
        if count < threshold:
            continue
        y0, y1 = band_examples[key]
        if y1 <= top_zone:
            header_cutoff = max(header_cutoff, y1 + 4)
        elif y0 >= bottom_zone:
            footer_cutoff = min(footer_cutoff, y0 - 4)

    return header_cutoff, footer_cutoff


def autocrop_whitespace(pix, threshold=250, padding=10):
    """Trim near-white margins on all sides of a rendered pixmap."""
    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
    arr = np.array(img.convert("L"))
    mask = arr < threshold

    if not mask.any():
        return img

    rows = np.where(mask.any(axis=1))[0]
    cols = np.where(mask.any(axis=0))[0]
    y0, y1 = int(rows[0]), int(rows[-1]) + 1
    x0, x1 = int(cols[0]), int(cols[-1]) + 1

    y0 = max(y0 - padding, 0)
    x0 = max(x0 - padding, 0)
    y1 = min(y1 + padding, img.height)
    x1 = min(x1 + padding, img.width)

    return img.crop((x0, y0, x1, y1))


def extract_questions(pdf_path, output_dir, zoom=2.0):
    os.makedirs(output_dir, exist_ok=True)
    doc = fitz.open(pdf_path)
    header_cutoff, footer_cutoff = detect_header_footer_bands(doc)

    results = []
    question_counter = 1

    for page_num in range(len(doc)):
        page = doc[page_num]
        blocks = page.get_text("blocks")

        found_markers = []
        for b in blocks:
            text = b[4].strip()
            first_word = text.split()[0] if text.split() else ""
            if NUM_REGEX.match(first_word):
                found_markers.append({
                    "number": int(first_word.rstrip(".")),
                    "y0": b[1],
                })
        found_markers.sort(key=lambda m: m["y0"])

        for i, marker in enumerate(found_markers):
            y_start = max(marker["y0"] - 5, header_cutoff)
            if i + 1 < len(found_markers):
                y_end = found_markers[i + 1]["y0"] - 5
            else:
                y_end = page.rect.height
            y_end = min(y_end, footer_cutoff)

            rect = fitz.Rect(0, y_start, page.rect.width, y_end)
            if rect.is_empty or rect.height < 10:
                continue

            pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=rect)
            img = autocrop_whitespace(pix)

            filename = f"question_{question_counter}.png"
            img.save(os.path.join(output_dir, filename))

            question_text = page.get_text("text", clip=rect).strip()

            results.append({
                "question_number": marker["number"],
                "sequence_id": question_counter,
                "page": page_num + 1,
                "text": question_text,
                "image_path": os.path.join(output_dir, filename),
            })
            question_counter += 1

    manifest_path = os.path.join(output_dir, "questions.json")
    with open(manifest_path, "w") as f:
        json.dump(results, f, indent=2)

    return results, manifest_path, (header_cutoff, footer_cutoff)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf_path")
    parser.add_argument("output_dir")
    parser.add_argument("--zoom", type=float, default=2.0)
    args = parser.parse_args()

    results, manifest_path, (hc, fc) = extract_questions(args.pdf_path, args.output_dir, args.zoom)
    print(f"Detected header cutoff: {hc:.1f}, footer cutoff: {fc:.1f}")
    print(f"Extracted {len(results)} questions -> {args.output_dir}")
    print(f"Manifest: {manifest_path}")
