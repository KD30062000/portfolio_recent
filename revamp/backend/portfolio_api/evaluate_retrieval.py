"""Run the local retrieval checkpoint against the bundled portfolio snapshot."""

import unittest
from unittest.mock import patch

from .embeddings import EmbeddingUnavailable
from .evidence import search_alternatives
from .retrieval import retrieve_evidence


class PortfolioRetrievalTests(unittest.TestCase):
    def test_semantic_paraphrases(self):
        cases = {
            "Have you made a dashboard load faster?": {"karbon-cash-flow-caching"},
            "Can you turn scanned bills into data?": {"arodek-document-automation", "karbon-invoice-extraction"},
            "How did Koushik automate browser regression checks?": {"karbon-regression-testing"},
        }
        for query, expected in cases.items():
            with self.subTest(query=query):
                lexical = search_alternatives([query], 5)
                self.assertFalse(expected.intersection(item.id for item in lexical))
                matches = retrieve_evidence(query, [query], 5)
                self.assertTrue(matches)
                self.assertIn(matches[0].id, expected)

    def test_unsupported_queries(self):
        for query in [
            "Kubernetes",
            "Have you led a Kubernetes migration?",
            "Did Koushik build a blockchain payment gateway?",
            "Has he implemented Kafka streaming at Karbon?",
        ]:
            with self.subTest(query=query):
                self.assertEqual(retrieve_evidence(query, [query], 5), [])

    def test_keyword_fallback_keeps_exact_matches(self):
        query = "Django"
        expected = search_alternatives([query], 5)
        self.assertIn("karbon-invoice-extraction", [item.id for item in expected])
        with patch("portfolio_api.retrieval.embed_query", side_effect=EmbeddingUnavailable):
            self.assertEqual(retrieve_evidence(query, [query], 5), expected)


if __name__ == "__main__":
    unittest.main(verbosity=2)
