//to extract question answer from futureskills website assesment for educational purposes demonstrating web scraping
const courseDoc =
    document
        .querySelector("iframe")
        .contentDocument
        .querySelector("#scormContentIframe")
        .contentDocument
        .querySelector("#content-frame")
        .contentDocument;

const quiz = courseDoc.querySelector(
    '[data-test-id="quiz-card"]'
);

if (!quiz) {
    throw new Error("Quiz not found");
}

const option = quiz.querySelector(
    '[data-test-id="quiz-card-option"]'
);

if (!option) {
    throw new Error("Quiz options not found");
}

const fiberKey = Object.keys(option)
    .find(key => key.startsWith("__reactFiber"));

if (!fiberKey) {
    throw new Error("React Fiber not found");
}

const fiber = option[fiberKey];

let node = fiber;
let quizItems = null;

for (let level = 0; node && level < 30; level++) {

    const props = node.memoizedProps;

    if (
        Array.isArray(props) &&
        props[0]?.props?.items
    ) {
        quizItems = props[0].props.items;
        break;
    }

    node = node.return;
}

if (!quizItems) {
    throw new Error("Quiz data not found");
}

const answerKey = quizItems.map(
    (question, index) => {

        const correctAnswer =
            question.answers.find(
                answer =>
                    answer.id === question.correct
            );

        return {
            questionNumber: index + 1,

            question: question.title
                .replace(/<[^>]*>/g, " ")
                .replace(/\s+/g, " ")
                .trim(),

            correctAnswer: correctAnswer
                ? correctAnswer.title
                    .replace(/<[^>]*>/g, " ")
                    .replace(/\s+/g, " ")
                    .trim()
                : "NOT FOUND"
        };
    }
);

console.log(
    "TOTAL QUESTIONS:",
    answerKey.length
);

console.table(answerKey);

window.answerKey = answerKey;

console.log(
    "Saved as window.answerKey"
);
