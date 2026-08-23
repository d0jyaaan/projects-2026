#!/usr/bin/env python3
"""
Dump raw text blocks (with page number and y-position) from a PDF as JSON.

Used for mark schemes, whose layout varies a lot between exam boards
(single-letter MCQ answer tables, multi-part marking-point rubrics, etc.)
-- rather than trying to hardcode a parser for every format, this script
just gives Claude the raw positioned text so it can read and match answers
to question numbers using its own judgment, the same way a human marker
would scan the page.
"""
import argparse
import json

import fitz


def extract_text_blocks(pdf_path):
    doc = fitz.open(pdf_path)
    pages = []
    for page_num in range(len(doc)):
        page = doc[page_num]
        blocks = []
        for b in page.get_text("blocks"):
            text = b[4].strip()
            if text:
                blocks.append({"y0": round(b[1], 1), "y1": round(b[3], 1), "text": text})
        blocks.sort(key=lambda x: x["y0"])
        pages.append({"page": page_num + 1, "blocks": blocks})
    return pages


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf_path")
    parser.add_argument("-o", "--output", help="Write JSON to this file instead of stdout")
    args = parser.parse_args()

    pages = extract_text_blocks(args.pdf_path)
    output = json.dumps(pages, indent=2)

    if args.output:
        with open(args.output, "w") as f:
            f.write(output)
        print(f"Wrote {sum(len(p['blocks']) for p in pages)} blocks across {len(pages)} pages -> {args.output}")
    else:
        print(output)
