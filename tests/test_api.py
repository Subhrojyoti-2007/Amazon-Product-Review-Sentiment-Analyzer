import unittest

from fastapi.testclient import TestClient

from api import app


class SentimentApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_endpoint(self):
        response = self.client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_evaluate_returns_dataset_and_metrics(self):
        response = self.client.post("/api/evaluate", data={"test_percent": "25"})

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["review_count"], 45)
        self.assertEqual(payload["counts"], {"positive": 15, "negative": 15, "neutral": 15})
        self.assertEqual(len(payload["confusion"]), 3)
        self.assertIn("f1_macro", payload["metrics"])

    def test_prediction_includes_probabilities(self):
        response = self.client.post(
            "/api/predict",
            data={
                "review": "The quality is excellent and I love this product.",
                "test_percent": "25",
            },
        )

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertIn(payload["sentiment"], {"positive", "negative", "neutral"})
        self.assertAlmostEqual(sum(payload["probabilities"].values()), 1.0)
        self.assertGreaterEqual(payload["confidence"], 0.0)

    def test_invalid_upload_returns_csv_error(self):
        response = self.client.post(
            "/api/evaluate",
            files={"file": ("reviews.csv", b"wrong,columns\none,two\n", "text/csv")},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("review", response.json()["detail"])

    def test_invalid_holdout_is_rejected(self):
        response = self.client.post(
            "/api/evaluate",
            data={"test_percent": "15"},
        )

        self.assertEqual(response.status_code, 422)
        self.assertIn("Holdout percentage", response.json()["detail"])


if __name__ == "__main__":
    unittest.main()
