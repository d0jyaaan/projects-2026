#!/usr/bin/env python3
"""
Heuristically pair question papers with their mark schemes inside a folder.

Strategy: normalize each filename by stripping known mark-scheme markers
(MS, SKEMA, SCHEME, ANSWER, ANS, JAWAPAN) and non-alphanumeric separators.
Files that normalize to the same key are paired; a file carrying a marker
is the mark scheme, one without is the question paper. Anything left
unmatched is reported separately rather than guessed at -- a wrong pairing
would silently corrupt every answer downstream, so an ambiguous case
should be surfaced to the user instead of resolved by guesswork.
"""
import argparse
import json
import os
import re
from collections import defaultdict

MARKER_REGEX = re.compile(r"(MS|SKEMA|SCHEME|ANSWER|ANS|JAWAPAN)", re.IGNORECASE)
SEPARATOR_REGEX = re.compile(r"[\s_\-]+")


def normalize_key(stem):
    stem = MARKER_REGEX.sub("", stem)
    stem = SEPARATOR_REGEX.sub("", stem)
    return stem.upper()


def pair_files(folder):
    pdfs = [f for f in os.listdir(folder) if f.lower().endswith(".pdf")]

    groups = defaultdict(list)
    for f in pdfs:
        stem = os.path.splitext(f)[0]
        is_mark_scheme = bool(MARKER_REGEX.search(stem))
        key = normalize_key(stem)
        groups[key].append({"filename": f, "is_mark_scheme": is_mark_scheme})

    pairs = []
    unmatched = []

    for key, files in groups.items():
        papers = [f for f in files if not f["is_mark_scheme"]]
        schemes = [f for f in files if f["is_mark_scheme"]]

        if len(papers) == 1 and len(schemes) == 1:
            pairs.append({
                "question_paper": papers[0]["filename"],
                "mark_scheme": schemes[0]["filename"],
            })
        elif len(papers) == 1 and len(schemes) == 0:
            unmatched.append({"filename": papers[0]["filename"], "reason": "no matching mark scheme found"})
        else:
            for f in files:
                unmatched.append({
                    "filename": f["filename"],
                    "reason": f"ambiguous group (key={key!r}, {len(papers)} paper(s), {len(schemes)} scheme(s))",
                })

    return pairs, unmatched


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder")
    args = parser.parse_args()

    pairs, unmatched = pair_files(args.folder)
    print(json.dumps({"pairs": pairs, "unmatched": unmatched}, indent=2))
