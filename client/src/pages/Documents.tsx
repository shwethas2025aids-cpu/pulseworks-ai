import { useState } from "react";
import {
  uploadDocument,
  askDocumentQuestion,
} from "../services/api";

export default function Documents() {
  const [file, setFile] = useState<File | null>(null);
  const [documentId, setDocumentId] = useState("");
  const [fileName, setFileName] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a PDF or DOCX file.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setAnswer("");

    try {
      const result = await uploadDocument(file);

      setDocumentId(result.documentId);
      setFileName(result.fileName);
      setSuccess(
        `Document uploaded successfully! ${result.totalChunks} text chunks processed.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = async () => {
    if (!question.trim()) {
      setError("Please enter a question.");
      return;
    }

    if (!documentId) {
      setError("Please upload a document first.");
      return;
    }

    setLoading(true);
    setError("");
    setAnswer("");

    try {
      const result = await askDocumentQuestion(
        question.trim(),
        documentId
      );

      setAnswer(result.answer);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Question failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 text-slate-900">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          AI Document Assistant
        </h1>

        <p className="text-slate-600 mt-2">
          Upload documents and ask questions using AI-powered
          vector search.
        </p>
      </div>

      {/* Upload Card */}
      <div className="bg-slate-900 text-white rounded-xl border border-slate-700 p-6 space-y-4 shadow-lg">
        <h2 className="text-xl font-semibold text-white">
          Upload Document
        </h2>

        <p className="text-slate-300 text-sm">
          Supported formats: PDF and DOCX (Maximum size: 10 MB)
        </p>

        <input
          type="file"
          accept=".pdf,.docx"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setError("");
            setSuccess("");
          }}
          className="block w-full text-slate-200 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-700 file:px-4 file:py-2 file:text-white hover:file:bg-slate-600"
        />

        {file && (
          <p className="text-sm text-blue-300">
            Selected: {file.name}
          </p>
        )}

        <button
          onClick={handleUpload}
          disabled={loading || !file}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50 transition"
        >
          {loading ? "Processing Document..." : "Upload & Process"}
        </button>

        {fileName && (
          <p className="text-green-400 font-medium">
            Uploaded: {fileName}
          </p>
        )}
      </div>

      {/* Question Card */}
      <div className="bg-slate-900 text-white rounded-xl border border-slate-700 p-6 space-y-4 shadow-lg">
        <h2 className="text-xl font-semibold text-white">
          Ask Questions
        </h2>

        <p className="text-slate-300 text-sm">
          Ask anything about your uploaded document.
        </p>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Example: What are the main topics discussed in this document?"
          className="w-full bg-white text-black placeholder-gray-500 border border-slate-300 rounded-lg p-3 min-h-28 focus:outline-none focus:ring-2 focus:ring-purple-500"
        />

        <button
          onClick={handleAsk}
          disabled={loading || !documentId}
          className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50 transition"
        >
          {loading ? "AI is Thinking..." : "Ask AI"}
        </button>

        {!documentId && (
          <p className="text-slate-400 text-sm">
            Upload a document first to enable questions.
          </p>
        )}

        {answer && (
          <div className="bg-slate-800 border border-slate-700 text-white p-5 rounded-lg">
            <h3 className="font-semibold text-lg text-green-400 mb-3">
              AI Answer
            </h3>

            <p className="whitespace-pre-wrap leading-relaxed text-slate-100">
              {answer}
            </p>
          </div>
        )}
      </div>

      {/* Status Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-lg">
          {success}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}
    </div>
  );
}