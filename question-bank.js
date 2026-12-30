const ALL_QUESTIONS_PAGE_URL =
  "https://mobile.teoria4u.co.il/students/learn/category/";
const QUESTIONS_API_URL =
  "https://api.teoria4u.co.il/umbraco/api/DataApi/GetQuestionsByCategoryID";

function normalizeText(text) {
  return text.normalize("NFKC").replace(/[\s\p{P}\p{Cf}]/gu, "");
}

function questionKey(question, options) {
  return JSON.stringify([
    normalizeText(question.replace(/^\s*\d+\.\s*/, "")),
    ...options.map(normalizeText).sort(),
  ]);
}

function createQuestionBank(questions) {
  return new Map(
    questions.map((q) => {
      const answers = [q.Answer01, q.Answer02, q.Answer03, q.Answer04];
      return [
        questionKey(q.QuestionText, answers),
        normalizeText(answers[q.CorrectAnswer - 1]),
      ];
    }),
  );
}

export async function loadQuestionBank(page, categoryId) {
  let apiResponse;
  const onResponse = (response) => {
    const request = response.request();
    if (
      response.url() === QUESTIONS_API_URL &&
      request.method() === "POST" &&
      request.postDataJSON()?.ID === categoryId
    ) {
      apiResponse = response;
    }
  };
  page.on("response", onResponse);

  try {
    const url = `${ALL_QUESTIONS_PAGE_URL}${encodeURIComponent(categoryId)}/questions`;
    await page.goto(url, { waitUntil: "networkidle" });

    // login
    if (page.url().includes("/login")) {
      console.log(
        "Please log in in the browser window, then press Enter in this terminal...",
      );
      await new Promise((resolve) => process.stdin.once("data", resolve));
      await page.goto(url, { waitUntil: "networkidle" });
    }

    if (!apiResponse?.ok()) {
      throw new Error(`Could not load questions for category ${categoryId}`);
    }

    const { questions } = await apiResponse.json();
    return createQuestionBank(questions);
  } finally {
    page.off("response", onResponse);
  }
}

export function pickAnswerIndex(question, options, questionBank) {
  const correctAnswer = questionBank.get(questionKey(question, options));
  const index = options.findIndex(
    (option) => normalizeText(option) === correctAnswer,
  );
  if (index === -1) {
    throw new Error(`No answer found for "${question}"`);
  }
  return index;
}
