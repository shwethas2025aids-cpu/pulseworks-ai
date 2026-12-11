const { pipeline } = require("@huggingface/transformers");

let extractor = null;

const getExtractor = async () => {
  if (!extractor) {
    const transformers = await import("@huggingface/transformers");

    extractor = await transformers.pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );
  }

  return extractor;
};

const generateEmbeddings = async (input) => {
  try {
    const model = await getExtractor();
    const texts = Array.isArray(input) ? input : [input];

    const embeddings = [];

    for (const text of texts) {
      const output = await model(text, {
        pooling: "mean",
        normalize: true,
      });

      embeddings.push(output.tolist()[0]);
    }

    return embeddings;
  } catch (error) {
    console.error("Local embedding error:", error.message);
    throw new Error("Failed to generate local document embeddings");
  }
};

module.exports = generateEmbeddings;