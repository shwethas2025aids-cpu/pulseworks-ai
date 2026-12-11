const DocumentChunk = require("../models/DocumentChunk");
const generateEmbeddings = require("../services/embeddings");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const crypto = require("crypto");

const extractText = async (file) => {
  if (file.mimetype === "application/pdf") {
    const result = await pdfParse(file.buffer);
    return result.text;
  }

  if (
    file.mimetype ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({
      buffer: file.buffer,
    });
    return result.value;
  }

  throw new Error("Only PDF and DOCX files are supported");
};

const chunkText = (text, size = 1000, overlap = 150) => {
  const chunks = [];

  for (let i = 0; i < text.length; i += size - overlap) {
    const chunk = text.slice(i, i + size).trim();

    if (chunk) chunks.push(chunk);
  }

  return chunks;
};

exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF or DOCX file",
      });
    }

    const text = await extractText(req.file);

    if (!text.trim()) {
      return res.status(400).json({
        success: false,
        message: "No readable text found in document",
      });
    }

    const chunks = chunkText(text);
    const embeddings = await generateEmbeddings(chunks);
    const documentId = crypto.randomUUID();

    const records = chunks.map((chunk, index) => ({
      userId: String(req.user.id),
      documentId,
      fileName: req.file.originalname,
      chunkIndex: index,
      text: chunk,
      embedding: embeddings[index],
    }));

    await DocumentChunk.insertMany(records);

    res.status(201).json({
      success: true,
      message: "Document uploaded and processed successfully",
      documentId,
      fileName: req.file.originalname,
      totalChunks: chunks.length,
    });
  } catch (error) {
    console.error("Document upload error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to process document",
    });
  }
};

exports.askQuestion = async (req, res) => {
  try {
    const { question, documentId } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question",
      });
    }

    const [questionEmbedding] = await generateEmbeddings([
      question.trim(),
    ]);

    const filter = {
      userId: String(req.user.id),
    };

    if (documentId) {
      filter.documentId = documentId;
    }

    const relevantChunks = await DocumentChunk.aggregate([
      {
        $vectorSearch: {
          index: "document_vector_index",
          path: "embedding",
          queryVector: questionEmbedding,
          numCandidates: 100,
          limit: 5,
          filter,
        },
      },
      {
        $project: {
          text: 1,
          fileName: 1,
          documentId: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]);

    if (!relevantChunks.length) {
      return res.status(404).json({
        success: false,
        message: "No relevant document content found",
      });
    }

    const context = relevantChunks
      .map((chunk) => chunk.text)
      .join("\n\n");

    const axios = require("axios");

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "nvidia/nemotron-3-ultra-550b-a55b:free",
        messages: [
          {
            role: "system",
            content:
              "Answer the user's question using only the provided document context. If the answer is not present, say you cannot find it in the document. Do not invent facts.",
          },
          {
            role: "user",
            content: `Document context:\n${context}\n\nQuestion: ${question}`,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    res.json({
      success: true,
      question,
      answer: response.data.choices[0].message.content,
      sources: relevantChunks.map((chunk) => chunk.fileName),
    });
  } catch (error) {
    console.error("Document Q&A error:", error.response?.data || error.message);

    res.status(500).json({
      success: false,
      message: "Failed to answer question. Check your Vector Search index and API configuration.",
    });
  }
};