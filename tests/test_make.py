import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from make import index


class Index(unittest.TestCase):
    def test_counts_across_shelves_and_keeps_first_copy(self):
        cells = [
            {"face": "f", "section": 1, "books": [{"id": "A"}, {"id": "A"}]},
            {"face": "f", "section": 1, "books": [{"id": "B"}]},
            {"face": "f", "section": 2, "books": [{"id": "C"}]},
        ]
        books = [{"id": "B", "isbns": ["0321179366"]}, {"id": "Z", "isbns": ["9780000000002"]}, {"id": "A"}]
        got = index(cells, books, [{"id": "C", "isbn": "9784004300014"}, {"id": "A"}])
        self.assertEqual(got["books"], {"A": ["f-1", 0], "B": ["f-1", 2], "C": ["f-2", 0]})
        only = index(cells, books, [], {"B"})
        self.assertEqual(only, {"books": {"B": ["f-1", 2]}, "isbns": {"9780321179364": "B"}})  # 位置は変わらない
        self.assertEqual(got["isbns"], {"9780321179364": "B", "9784004300014": "C"})


if __name__ == "__main__":
    unittest.main()
