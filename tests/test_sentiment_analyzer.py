import unittest

from sentiment_analyzer import LABELS, load_dataset, preprocess_text, train_and_evaluate


class SentimentAnalyzerTests(unittest.TestCase):
    def test_preprocess_removes_markup_and_normalizes_case(self):
        self.assertEqual(
            preprocess_text("<b>Great</b> PRODUCT https://example.com"),
            "great product",
        )

    def test_load_dataset_normalizes_labels(self):
        import io

        dataset = load_dataset(
            io.BytesIO(
                b"review,sentiment\n\"Works great\", POSITIVE \n"
                b"\"Not worth it\",Negative\n\"It is okay\",Neutral\n"
            )
        )
        self.assertEqual(dataset["sentiment"].tolist(), list(LABELS))

    def test_load_dataset_rejects_unknown_sentiment(self):
        import io

        with self.assertRaisesRegex(ValueError, "Invalid labels"):
            load_dataset(
                io.BytesIO(
                    b"review,sentiment\n\"Works great\",happy\n"
                )
            )

    def test_model_evaluates_and_predicts_three_sentiments(self):
        reviews = [
            "excellent quality and works perfectly",
            "love this useful and reliable product",
            "great value and fast delivery",
            "very happy with this purchase",
            "fantastic product highly recommend",
            "does exactly what I needed",
            "terrible quality and stopped working",
            "hate this useless broken product",
            "poor value and very disappointing",
            "very unhappy with this purchase",
            "awful product do not recommend",
            "does not work as promised",
            "the product is okay and average",
            "it works as expected nothing special",
            "ordinary quality for the price",
            "delivery was normal and product is fine",
            "neither good nor bad just average",
            "a basic product with standard features",
        ]
        labels = [LABELS[0]] * 6 + [LABELS[1]] * 6 + [LABELS[2]] * 6

        result = train_and_evaluate(reviews, labels)

        self.assertEqual(set(result.confusion.index), set(LABELS))
        self.assertEqual(
            set(result.model.predict(["An excellent and reliable product"])),
            {LABELS[0]},
        )
        self.assertTrue(all(0 <= score <= 1 for score in result.metrics.values()))

    def test_train_requires_all_three_labels(self):
        with self.assertRaisesRegex(ValueError, "all three"):
            train_and_evaluate(["good", "bad"], ["positive", "negative"])


if __name__ == "__main__":
    unittest.main()
