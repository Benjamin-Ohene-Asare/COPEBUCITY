
import re

from presenter.models import (
    BibleBook,
    BibleTranslation,
    BibleVerse,
)


BOOK_ALIASES = {
    "gen": "Genesis",
    "genesis": "Genesis",
    "exo": "Exodus",
    "exod": "Exodus",
    "exodus": "Exodus",
    "lev": "Leviticus",
    "leviticus": "Leviticus",
    "num": "Numbers",
    "numbers": "Numbers",
    "deut": "Deuteronomy",
    "deuteronomy": "Deuteronomy",
    "josh": "Joshua",
    "joshua": "Joshua",
    "judg": "Judges",
    "judges": "Judges",
    "ps": "Psalms",
    "psalm": "Psalms",
    "psalms": "Psalms",
    "prov": "Proverbs",
    "proverbs": "Proverbs",
    "isa": "Isaiah",
    "isaiah": "Isaiah",
    "jer": "Jeremiah",
    "jeremiah": "Jeremiah",
    "matt": "Matthew",
    "matthew": "Matthew",
    "mark": "Mark",
    "luke": "Luke",
    "john": "John",
    "jn": "John",
    "acts": "Acts",
    "rom": "Romans",
    "romans": "Romans",
    "1 cor": "1 Corinthians",
    "1 corinthians": "1 Corinthians",
    "2 cor": "2 Corinthians",
    "2 corinthians": "2 Corinthians",
    "gal": "Galatians",
    "galatians": "Galatians",
    "eph": "Ephesians",
    "ephesians": "Ephesians",
    "phil": "Philippians",
    "philippians": "Philippians",
    "col": "Colossians",
    "colossians": "Colossians",
    "1 thess": "1 Thessalonians",
    "1 thessalonians": "1 Thessalonians",
    "2 thess": "2 Thessalonians",
    "2 thessalonians": "2 Thessalonians",
    "1 tim": "1 Timothy",
    "1 timothy": "1 Timothy",
    "2 tim": "2 Timothy",
    "2 timothy": "2 Timothy",
    "titus": "Titus",
    "philem": "Philemon",
    "philemon": "Philemon",
    "heb": "Hebrews",
    "hebrews": "Hebrews",
    "james": "James",
    "1 pet": "1 Peter",
    "1 peter": "1 Peter",
    "2 pet": "2 Peter",
    "2 peter": "2 Peter",
    "1 john": "1 John",
    "2 john": "2 John",
    "3 john": "3 John",
    "jude": "Jude",
    "rev": "Revelation",
    "revelation": "Revelation",
}


NUMBERED_BOOKS = {
    "first": "1",
    "second": "2",
    "third": "3",
    "1st": "1",
    "2nd": "2",
    "3rd": "3",
}


def normalize_spoken_reference(text):
    text = text.lower().strip()

    text = re.sub(
        r"\b(chapter|chapters|verse|verses)\b",
        " ",
        text,
    )

    text = re.sub(
        r"\b(first|1st)\s+(?=[a-z])",
        "1 ",
        text,
    )

    text = re.sub(
        r"\b(second|2nd)\s+(?=[a-z])",
        "2 ",
        text,
    )

    text = re.sub(
        r"\b(third|3rd)\s+(?=[a-z])",
        "3 ",
        text,
    )

    text = re.sub(r"\s+", " ", text)

    return text.strip()


def get_translation(code="KJV"):
    translation = (
        BibleTranslation.objects
        .filter(
            abbreviation__iexact=code,
            is_active=True,
        )
        .first()
    )

    if translation:
        return translation

    return (
        BibleTranslation.objects
        .filter(
            is_default=True,
            is_active=True,
        )
        .first()
    )


def build_book_candidates():
    books = list(BibleBook.objects.all())

    candidates = {}

    for book in books:
        names = {
            book.name.lower().strip(),
        }

        if book.abbreviation:
            names.add(book.abbreviation.lower().strip())

        for alias, canonical_name in BOOK_ALIASES.items():
            if canonical_name.lower() == book.name.lower():
                names.add(alias.lower())

        # Support spoken numbered books.
        parts = book.name.split(" ", 1)

        if len(parts) == 2 and parts[0] in {"1", "2", "3"}:
            number, base_name = parts

            word_number = {
                "1": "first",
                "2": "second",
                "3": "third",
            }[number]

            ordinal_number = {
                "1": "1st",
                "2": "2nd",
                "3": "3rd",
            }[number]

            names.add(f"{word_number} {base_name.lower()}")
            names.add(f"{ordinal_number} {base_name.lower()}")

        for name in names:
            if name:
                candidates[name] = book

    return sorted(
        candidates.items(),
        key=lambda item: len(item[0]),
        reverse=True,
    )


def detect_scripture_references(
    transcript,
    translation_code="KJV",
):
    if not transcript:
        return []

    original_text = transcript

    normalized = normalize_spoken_reference(
        transcript
    )

    translation = get_translation(
        translation_code
    )

    if not translation:
        return []

    results = []
    seen = set()

    candidates = build_book_candidates()

    for spoken_book, book in candidates:
        escaped_book = re.escape(spoken_book)

        pattern = (
            rf"(?<![a-z]){escaped_book}"
            rf"\s+(\d+)"
            rf"\s*(?::|,|\s)\s*"
            rf"(\d+)\b"
        )

        for match in re.finditer(pattern, normalized):
            chapter = int(match.group(1))
            verse_number = int(match.group(2))

            key = (
                book.id,
                chapter,
                verse_number,
            )

            if key in seen:
                continue

            bible_verse = (
                BibleVerse.objects
                .filter(
                    translation=translation,
                    book=book,
                    chapter=chapter,
                    verse=verse_number,
                )
                .first()
            )

            if not bible_verse:
                continue

            seen.add(key)

            results.append({
                "id": bible_verse.id,
                "book_name": book.name,
                "chapter": chapter,
                "verse": verse_number,
                "reference": (
                    f"{book.name} "
                    f"{chapter}:{verse_number}"
                ),
                "text": bible_verse.text,
                "translation_abbreviation": (
                    translation.abbreviation
                ),
                "source": original_text,
                "confidence": 1.0,
            })

    return results
