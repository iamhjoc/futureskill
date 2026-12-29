// for completing the couse using automation
(async () => {
    const WAIT = 1500;
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

    const courseDoc =
        document
            .querySelector("iframe")
            .contentDocument
            .querySelector("#scormContentIframe")
            .contentDocument
            .querySelector("#content-frame")
            .contentDocument;

    console.log("Course loaded:", courseDoc.location.href);

    function isVisible(element) {
        const rect = element.getBoundingClientRect();
        const style = courseDoc.defaultView.getComputedStyle(element);

        return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            style.opacity !== "0"
        );
    }

    async function clickElement(element, description) {
        console.log("CLICKING:", description);
        element.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
        await sleep(500);
        element.click();
        await sleep(WAIT);
    }

    console.log("\n========== ACCORDIONS ==========");
    const accordions = [
        ...courseDoc.querySelectorAll("button.blocks-accordion__header")
    ];
    console.log("Accordions found:", accordions.length);

    for (let i = 0; i < accordions.length; i++) {
        const currentAccordions = [
            ...courseDoc.querySelectorAll("button.blocks-accordion__header")
        ];
        const button = currentAccordions[i];

        if (!button) continue;

        if (!isVisible(button)) {
            console.log("Skipping hidden accordion:", i + 1);
            continue;
        }

        const expanded = button.getAttribute("aria-expanded");
        if (expanded === "true") {
            console.log("Already open:", i + 1);
            continue;
        }

        const name = (button.innerText || "").replace(/\s+/g, " ").trim();
        await clickElement(button, `Accordion ${i + 1}: ${name}`);
    }

    console.log("\n========== TABS / RECTANGLE BOXES ==========");
    const tabs = [
        ...courseDoc.querySelectorAll("button.blocks-tabs__header-item")
    ];
    console.log("Tabs found:", tabs.length);

    for (let i = 0; i < tabs.length; i++) {
        const currentTabs = [
            ...courseDoc.querySelectorAll("button.blocks-tabs__header-item")
        ];
        const tab = currentTabs[i];

        if (!tab) continue;

        if (!isVisible(tab)) {
            console.log("Skipping hidden tab:", i + 1);
            continue;
        }

        const name = (tab.innerText || "").replace(/\s+/g, " ").trim();
        const selected = tab.getAttribute("aria-selected");

        if (selected === "true") {
            console.log("Already selected:", name);
            continue;
        }

        await clickElement(tab, `Tab ${i + 1}: ${name}`);
    }

    console.log("\n========== FINISHED ==========");
})();