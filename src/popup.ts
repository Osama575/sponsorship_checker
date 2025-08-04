function detectCompanyInTab(): string {
    let name = "";

    const lnEl = document.querySelector<
        HTMLAnchorElement | HTMLSpanElement
    >(
        ".jobs-unified-top-card__company-name a, .jobs-unified-top-card__company-name"
    );
    if (lnEl) name = lnEl.textContent?.trim() ?? "";

    if (!name) {
        const indEl = document.querySelector<HTMLElement>(
            ".jobsearch-InlineCompanyRating div, .jobsearch-CompanyInfoContainer div"
        );
        if (indEl) name = indEl.textContent?.trim() ?? "";
    }

    if (!name) {
        name = document.title.split("|")[0].trim();
    }

    return name;
}

chrome.tabs.query(
    { active: true, currentWindow: true },
    ([tab]) => {
        if (!tab.id) return;
        chrome.scripting.executeScript(
            { target: { tabId: tab.id }, func: detectCompanyInTab },
            (results) => {
                const comp = results?.[0]?.result ?? "Unknown";
                chrome.runtime.sendMessage(
                    { type: "checkCompany", company: comp },
                    (res: { sponsored: boolean }) => {
                        const info = document.getElementById("info")!;
                        if (res.sponsored) {
                            info.innerHTML = `<strong>${comp}</strong> OFFERS sponsorship ✓`;
                        } else {
                            info.innerHTML = `<strong>${comp}</strong> does NOT ✖`;
                        }
                    }
                );
            }
        );
    }
);
