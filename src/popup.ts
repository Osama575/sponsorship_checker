function detectCompanyInTab(): string {
    let name = "";

    // LinkedIn selectors
    const lnEl = document.querySelector<HTMLAnchorElement | HTMLSpanElement>(
        ".jobs-unified-top-card__company-name a, .jobs-unified-top-card__company-name"
    );
    if (lnEl) name = lnEl.textContent?.trim() ?? "";

    // Indeed selectors
    if (!name) {
        const indEl = document.querySelector<HTMLElement>(
            ".jobsearch-InlineCompanyRating div, .jobsearch-CompanyInfoContainer div"
        );
        if (indEl) name = indEl.textContent?.trim() ?? "";
    }

    // Glassdoor selectors
    if (!name) {
        const gdEl = document.querySelector<HTMLElement>(
            "[data-test='employer-name'], .css-87uc0g"
        );
        if (gdEl) name = gdEl.textContent?.trim() ?? "";
    }

    // Fallback to page title
    if (!name) {
        name = document.title.split("|")[0].split("-")[0].trim();
    }

    return name;
}

function getCurrentSite(): string {
    const hostname = window.location.hostname;
    if (hostname.includes('linkedin.com')) return 'LinkedIn';
    if (hostname.includes('indeed.')) return 'Indeed';
    if (hostname.includes('glassdoor.')) return 'Glassdoor';
    if (hostname.includes('monster.')) return 'Monster';
    if (hostname.includes('ziprecruiter.')) return 'ZipRecruiter';
    return 'Unknown';
}

// Get elements
const info = document.getElementById("info")!;
const statsEl = document.getElementById("stats")!;
const siteEl = document.getElementById("site")!;

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
    if (!tab?.id) {
        info.innerHTML = `<span class="error">❌ Could not access tab</span>`;
        return;
    }

    const tabId = tab.id!; // Already checked above

    // Detect site first
    chrome.scripting.executeScript(
        { target: { tabId: tabId }, func: getCurrentSite },
        (siteResults) => {
            const site = siteResults?.[0]?.result ?? "Unknown";
            siteEl.innerHTML = `<strong>Site:</strong> ${site}`;

            // Then detect company
            chrome.scripting.executeScript(
                { target: { tabId: tabId }, func: detectCompanyInTab },
                (results) => {
                    const comp = results?.[0]?.result ?? "";

                    if (!comp || comp === "Unknown") {
                        info.innerHTML = `<span class="warning">⚠️ No company detected on this page</span>`;
                        return;
                    }

                    // Check sponsorship
                    chrome.runtime.sendMessage(
                        { type: "checkCompany", company: comp },
                        (res: { sponsored: boolean } | undefined) => {
                            if (chrome.runtime.lastError) {
                                info.innerHTML = `<span class="error">❌ Error: ${chrome.runtime.lastError.message}</span>`;
                                return;
                            }

                            if (!res) {
                                info.innerHTML = `<span class="error">❌ No response from background script</span>`;
                                return;
                            }

                            if (res.sponsored) {
                                info.innerHTML = `
                                    <div class="company-name">${comp}</div>
                                    <div class="result sponsors">✅ OFFERS Visa Sponsorship</div>
                                `;
                            } else {
                                info.innerHTML = `
                                    <div class="company-name">${comp}</div>
                                    <div class="result no-sponsors">❌ Does NOT Sponsor Visas</div>
                                `;
                            }
                        }
                    );

                    // Get stats
                    chrome.runtime.sendMessage({ type: "getStats" }, (stats: any) => {
                        if (stats) {
                            const cacheRate = stats.totalChecks > 0
                                ? ((stats.cacheHits / stats.totalChecks) * 100).toFixed(1)
                                : "0";

                            statsEl.innerHTML = `
                                <div class="stats-grid">
                                    <div><strong>Total Checks:</strong> ${stats.totalChecks}</div>
                                    <div><strong>Cache Hit Rate:</strong> ${cacheRate}%</div>
                                    <div><strong>Registry Size:</strong> ${stats.registrySize.toLocaleString()}</div>
                                    <div><strong>Exact Matches:</strong> ${stats.exactMatches}</div>
                                    <div><strong>Fuzzy Matches:</strong> ${stats.fuzzyMatches}</div>
                                </div>
                            `;
                        }
                    });
                }
            );
        }
    );
});
