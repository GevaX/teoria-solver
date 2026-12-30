import { chromium } from "playwright";
import readline from "node:readline";
import { setTimeout } from "node:timers/promises";
import { loadQuestionBank, pickAnswerIndex } from "./question-bank.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const PAGE_URL = "https://mobile.teoria4u.co.il/students/test/";

async function runQuizAutomation(testNumber) {
  const context = await chromium.launchPersistentContext("./user-data", {
    headless: false,
  });
  const page = context.pages()[0] || (await context.newPage());
  const questionBank = await loadQuestionBank(page, testNumber);
  await page.goto(PAGE_URL + testNumber, { waitUntil: "networkidle" });

  const totalQuestions = await page
    .locator("select.form-control option")
    .count();

  for (let i = 0; i < totalQuestions; i++) {
    const questionText =
      (await page.locator("app-test h4").last().textContent())?.trim() || "";
    const optionLabels = await page.locator(".frb-title").allTextContents();

    const chosenIndex = pickAnswerIndex(
      questionText,
      optionLabels,
      questionBank,
    );
    console.log(`Question ${i + 1}: "${questionText}"`);
    console.log(`Options: ${optionLabels.join(", ")}`);
    console.log(`Chosen answer index: ${chosenIndex}`);
    console.log(`Chosen answer text: "${optionLabels[chosenIndex]}"`);
    console.log("--------------------------------------------------");

    // await setTimeout(5000);
    await page.locator(`label[for="radio-button-${chosenIndex}"]`).click();
  }
}

// the test number is the number in the end of the URL
rl.question("Enter the test number: ", async (testNumber) => {
  await runQuizAutomation(testNumber);
  rl.close();
});
