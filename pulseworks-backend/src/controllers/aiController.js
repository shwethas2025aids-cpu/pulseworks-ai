const summarizeTask = async (req, res, next) => {
  try {
    const { title, description } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required",
      });
    }

    if (title.length > 200 || (description || "").length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Task content is too long",
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({
        success: false,
        message: "AI service is not configured",
      });
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "nvidia/nemotron-3-ultra-550b-a55b:free",
        messages: [
          {
            role: "system",
            content: "Summarize work tasks clearly in 2-3 concise sentences. Mention the goal and key action. Do not invent details.",
          },
          {
            role: "user",
            content: `Task title: ${title}\nDescription: ${description || "No description provided"}`,
          },
        ],
        max_tokens: 150,
        temperature: 0.3,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
  console.error("AI provider error:", response.status, result);

  return res.status(502).json({
    success: false,
    message: result.error?.message || "AI summarization provider failed",
  });
}

    const summary = result.choices?.[0]?.message?.content?.trim();

    if (!summary) {
      return res.status(502).json({
        success: false,
        message: "AI returned an empty summary",
      });
    }

    res.status(200).json({
      success: true,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { summarizeTask };
