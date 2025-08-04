// Enhanced interactive sponsorship checker
class SponsorshipChecker {
    private sponsorshipCache = new Map<string, boolean>();
    private observer: MutationObserver;

    constructor() {
        this.init();
        this.observer = new MutationObserver(() => this.checkAllCompanies());
        this.observer.observe(document.body, { childList: true, subtree: true });
    }

    private init() {
        this.injectStyles();
        this.checkAllCompanies();
    }

    private injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
      .sponsorship-indicator {
        display: inline-block;
        margin-left: 8px;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: bold;
        cursor: help;
      }
      .sponsorship-yes {
        background: #28a745;
        color: white;
      }
      .sponsorship-no {
        background: #dc3545;
        color: white;
      }
      .sponsorship-loading {
        background: #ffc107;
        color: black;
      }
      .company-highlight-yes {
        background: linear-gradient(120deg, #28a74520 0%, #28a74520 100%);
        border-left: 3px solid #28a745;
        padding-left: 4px;
      }
      .company-highlight-no {
        background: linear-gradient(120deg, #dc354520 0%, #dc354520 100%);
        border-left: 3px solid #dc3545;
        padding-left: 4px;
      }
    `;
        document.head.appendChild(style);
    }

    private getCompanySelectors(): string[] {
        return [
            // LinkedIn
            ".jobs-unified-top-card__company-name a",
            ".jobs-unified-top-card__company-name",
            ".job-card-container__company-name",
            ".jobs-search-results-list .job-result-card__company-name",

            // Indeed
            ".jobsearch-InlineCompanyRating div",
            ".jobsearch-CompanyInfoContainer div",
            "[data-testid='company-name']",
            ".companyName",

            // Generic
            "[class*='company']",
            "[class*='employer']",
        ];
    }

    private async checkAllCompanies() {
        const selectors = this.getCompanySelectors();
        const companyElements = new Set<HTMLElement>();

        selectors.forEach(selector => {
            document.querySelectorAll<HTMLElement>(selector).forEach(el => {
                if (el.textContent?.trim() && el.textContent.trim().length > 2) {
                    companyElements.add(el);
                }
            });
        });

        for (const element of companyElements) {
            await this.checkCompanyElement(element);
        }
    }

    private async checkCompanyElement(element: HTMLElement) {
        const companyName = element.textContent?.trim();
        if (!companyName || companyName.length < 3) return;

        // Skip if already processed
        if (element.querySelector('.sponsorship-indicator')) return;

        // Add loading indicator
        const indicator = this.createIndicator('⏳', 'Checking...', 'sponsorship-loading');
        element.appendChild(indicator);

        try {
            const isSponsored = await this.checkSponsorship(companyName);
            this.updateIndicator(element, isSponsored, companyName);
            this.highlightCompany(element, isSponsored);
        } catch (error) {
            console.error('Sponsorship check failed:', error);
            indicator.remove();
        }
    }

    private createIndicator(text: string, title: string, className: string): HTMLSpanElement {
        const indicator = document.createElement('span');
        indicator.className = `sponsorship-indicator ${className}`;
        indicator.textContent = text;
        indicator.title = title;
        return indicator;
    }

    private updateIndicator(element: HTMLElement, isSponsored: boolean, companyName: string) {
        const loadingIndicator = element.querySelector('.sponsorship-loading');
        if (loadingIndicator) {
            loadingIndicator.remove();
        }

        const text = isSponsored ? '✅ VISA' : '❌ NO VISA';
        const title = isSponsored
            ? `${companyName} sponsors work visas`
            : `${companyName} does not sponsor work visas`;
        const className = isSponsored ? 'sponsorship-yes' : 'sponsorship-no';

        const indicator = this.createIndicator(text, title, className);
        element.appendChild(indicator);

        // Update badge
        chrome.runtime.sendMessage({
            type: "setBadge",
            text: isSponsored ? "✔" : "✖"
        });
    }

    private highlightCompany(element: HTMLElement, isSponsored: boolean) {
        const highlightClass = isSponsored ? 'company-highlight-yes' : 'company-highlight-no';
        element.classList.add(highlightClass);
    }

    private async checkSponsorship(companyName: string): Promise<boolean> {
        // Check cache first
        if (this.sponsorshipCache.has(companyName)) {
            return this.sponsorshipCache.get(companyName)!;
        }

        return new Promise((resolve) => {
            chrome.runtime.sendMessage(
                { type: "checkCompany", company: companyName },
                (response: { sponsored: boolean }) => {
                    const isSponsored = response?.sponsored || false;
                    this.sponsorshipCache.set(companyName, isSponsored);
                    resolve(isSponsored);
                }
            );
        });
    }
}

// Start the enhanced sponsorship checker
new SponsorshipChecker();
