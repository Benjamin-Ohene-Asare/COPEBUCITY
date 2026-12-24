
import json
import time
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import OperationalError, connection, transaction

from presenter.models import BibleBook, BibleTranslation, BibleVerse


class Command(BaseCommand):
    help = "Import KJV Bible data from JSON using efficient batch inserts."

    BATCH_SIZE = 500
    MAX_RETRIES = 3

    def add_arguments(self, parser):
        parser.add_argument(
            "json_file",
            nargs="?",
            default="bible_data/kjv.json",
        )

    def handle(self, *args, **options):
        file_path = Path(options["json_file"])

        if not file_path.exists():
            raise CommandError(f"File not found: {file_path}")

        self.stdout.write("Reading Bible JSON file...")

        try:
            with file_path.open("r", encoding="utf-8") as file:
                data = json.load(file)
        except (json.JSONDecodeError, OSError) as exc:
            raise CommandError(f"Could not read Bible JSON: {exc}")

        if data.get("version") != "kjv":
            raise CommandError("Invalid KJV JSON file.")

        books_data = data.get("books", [])

        if len(books_data) != 66:
            raise CommandError(
                f"Expected 66 books, found {len(books_data)}."
            )

        self.stdout.write("Preparing KJV translation...")

        translation, _ = BibleTranslation.objects.update_or_create(
            abbreviation="KJV",
            defaults={
                "name": "King James Version",
                "language": "English",
                "is_active": True,
                "is_default": True,
            },
        )

        total_verses = sum(
            len(chapter.get("verses", []))
            for book in books_data
            for chapter in book.get("chapters", [])
        )

        imported = 0
        batch = []

        self.stdout.write(
            f"Preparing {len(books_data)} books and {total_verses} verses..."
        )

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
                    batch.append(
                        BibleVerse(
                            translation=translation,
                            book=book,
                            chapter=chapter_data["chapter"],
                            verse=verse_data["number"],
                            text=verse_data["text"],
                        )
                    )

                    if len(batch) >= self.BATCH_SIZE:
                        self.save_batch(batch)
                        imported += len(batch)
                        batch.clear()

                        self.stdout.write(
                            f"Imported {imported:,} / {total_verses:,} verses..."
                        )

        if batch:
            self.save_batch(batch)
            imported += len(batch)

        self.stdout.write(
            self.style.SUCCESS(
                f"KJV import complete: "
                f"{BibleBook.objects.count()} books, "
                f"{imported:,} verses processed."
            )
        )

    def save_batch(self, batch):
        for attempt in range(1, self.MAX_RETRIES + 1):
            try:
                connection.close_if_unusable_or_obsolete()

                with transaction.atomic():
                    BibleVerse.objects.bulk_create(
                        batch,
                        batch_size=self.BATCH_SIZE,
                        update_conflicts=True,
                        unique_fields=[
                            "translation",
                            "book",
                            "chapter",
                            "verse",
                        ],
                        update_fields=["text"],
                    )

                return

            except OperationalError:
                connection.close()

                if attempt == self.MAX_RETRIES:
                    raise

                wait_seconds = attempt * 3

                self.stderr.write(
                    f"Database connection interrupted. "
                    f"Retrying in {wait_seconds} seconds "
                    f"({attempt}/{self.MAX_RETRIES})..."
                )

                time.sleep(wait_seconds)
