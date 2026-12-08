
import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from presenter.models import BibleBook, BibleTranslation, BibleVerse


class Command(BaseCommand):
    help = "Import KJV Bible data from JSON."

    def add_arguments(self, parser):
        parser.add_argument(
            "json_file",
            nargs="?",
            default="bible_data/kjv.json",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        file_path = Path(options["json_file"])

        if not file_path.exists():
            raise CommandError(f"File not found: {file_path}")

        with file_path.open("r", encoding="utf-8") as file:
            data = json.load(file)

        if data.get("version") != "kjv":
            raise CommandError("Invalid KJV JSON file.")

        books_data = data.get("books", [])

        if len(books_data) != 66:
            raise CommandError(
                f"Expected 66 books, found {len(books_data)}."
            )

        translation, _ = BibleTranslation.objects.update_or_create(
            abbreviation="KJV",
            defaults={
                "name": "King James Version",
                "language": "English",
                "is_active": True,
                "is_default": True,
            },
        )

        imported = 0

        for book_data in books_data:
            testament = (
                "old" if book_data["testament"] == "OT" else "new"
            )

            book, _ = BibleBook.objects.update_or_create(
                book_number=book_data["bookId"],
                defaults={
                    "name": book_data["englishName"],
                    "abbreviation": book_data["book"],
                    "testament": testament,
                },
            )

            for chapter_data in book_data["chapters"]:
                for verse_data in chapter_data["verses"]:
                    BibleVerse.objects.update_or_create(
                        translation=translation,
                        book=book,
                        chapter=chapter_data["chapter"],
                        verse=verse_data["number"],
                        defaults={"text": verse_data["text"]},
                    )
                    imported += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"KJV import complete: "
                f"{BibleBook.objects.count()} books, "
                f"{imported} verses processed."
            )
        )
