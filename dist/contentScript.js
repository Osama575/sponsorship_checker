"use strict";
// Enhanced Sponsorship Checker with Improved Normalization & Performance UX
// Global flag to prevent multiple instances
if (window.sponsorshipCheckerInitialized) {
    console.log('Sponsorship checker already initialized, skipping...');
}
else {
    window.sponsorshipCheckerInitialized = true;
    // Debounce utility
    function debounce(fn, delay) {
        let timer;
        return function (...args) {
            clearTimeout(timer);
            timer = window.setTimeout(() => fn.apply(this, args), delay);
        };
    }
    class SponsorshipChecker {
        constructor() {
            this.sponsorshipCache = new Map();
            this.processedElements = new WeakSet();
            this.isRunning = false;
            this.injectStyles();
            this.debouncedCheck = debounce(() => this.checkAllCompanies(), 300);
            // Observe DOM changes & debounce
            this.mutationObserver = new MutationObserver(this.debouncedCheck.bind(this));
            this.mutationObserver.observe(document.body, { childList: true, subtree: true });
            // Observe visibility
            this.visibilityObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        this.checkCompanyElement(entry.target);
                        this.visibilityObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1 });
            // Initial run with delay to ensure DOM is ready
            setTimeout(() => this.checkAllCompanies(), 1000);
        }
        injectStyles() {
            // Check if styles already exist
            if (document.getElementById('sponsorship-checker-styles')) {
                return;
            }
            const style = document.createElement('style');
            style.id = 'sponsorship-checker-styles';
            style.textContent = `
                .sponsorship-indicator { display: inline-block; margin-left:8px; padding:2px 6px; border-radius:4px; font-size:12px; font-weight:bold; cursor:help; }
                .sponsorship-yes { background:#28a745; color:white; }
                .sponsorship-no { background:#dc3545; color:white; }
                .sponsorship-loading { background:#ffc107; color:black; }
                .company-highlight-yes { background: linear-gradient(120deg, #28a74520 0%, #28a74520 100%); border-left:3px solid #28a745; padding-left:4px; }
                .company-highlight-no { background: linear-gradient(120deg, #dc354520 0%, #dc354520 100%); border-left:3px solid #dc3545; padding-left:4px; }
            `;
            document.head.appendChild(style);
        }
        getCompanySelectors() {
            return [
                ".jobs-unified-top-card__company-name a",
                ".jobs-unified-top-card__company-name",
                ".job-card-container__company-name",
                ".jobs-search-results-list .job-result-card__company-name",
                ".jobsearch-InlineCompanyRating div",
                ".jobsearch-CompanyInfoContainer div",
                "[data-testid='company-name']",
                ".companyName",
                "[class*='company']",
                "[class*='employer']",
            ];
        }
        checkAllCompanies() {
            if (this.isRunning)
                return;
            this.isRunning = true;
            try {
                const elements = new Set();
                this.getCompanySelectors().forEach(sel => {
                    document.querySelectorAll(sel).forEach(el => {
                        const textContent = el.textContent?.trim();
                        if (textContent && textContent.length > 2 && !this.processedElements.has(el) && !el.querySelector('.sponsorship-indicator')) {
                            elements.add(el);
                        }
                    });
                });
                // Observe for visibility & defer check
                elements.forEach(el => this.visibilityObserver.observe(el));
            }
            finally {
                this.isRunning = false;
            }
        }
        async checkCompanyElement(element) {
            // Skip if already processed or has indicators
            if (this.processedElements.has(element) || element.querySelector('.sponsorship-indicator')) {
                return;
            }
            const name = element.textContent?.trim();
            if (!name || name.length < 3)
                return;
            // Mark as processed immediately to prevent duplicates
            this.processedElements.add(element);
            // Remove any existing indicators first
            this.removeExistingIndicators(element);
            // Loading
            const loading = this.createIndicator('⏳', 'Checking...', 'sponsorship-loading');
            element.appendChild(loading);
            try {
                const sponsored = await this.fetchSponsorship(name);
                loading.remove();
                this.updateIndicator(element, sponsored, name);
                this.highlightCompany(element, sponsored);
            }
            catch {
                loading.remove();
                // Remove from processed set if failed
                this.processedElements.delete(element);
            }
        }
        removeExistingIndicators(element) {
            // Remove any existing sponsorship indicators
            element.querySelectorAll('.sponsorship-indicator').forEach(indicator => {
                indicator.remove();
            });
            // Remove highlight classes
            element.classList.remove('company-highlight-yes', 'company-highlight-no');
        }
        createIndicator(symbol, title, cls) {
            const span = document.createElement('span');
            span.className = `sponsorship-indicator ${cls}`;
            span.textContent = symbol;
            span.title = title;
            return span;
        }
        updateIndicator(el, yes, name) {
            // Double-check no existing indicators
            this.removeExistingIndicators(el);
            const text = yes ? '✅ VISA' : '❌ NO VISA';
            const cls = yes ? 'sponsorship-yes' : 'sponsorship-no';
            const ind = this.createIndicator(text, `${name} ${yes ? 'sponsors' : 'does not sponsor'} work visas`, cls);
            el.appendChild(ind);
            chrome.runtime.sendMessage({ type: 'setBadge', text: yes ? '✔' : '✖' });
        }
        highlightCompany(el, yes) {
            el.classList.add(yes ? 'company-highlight-yes' : 'company-highlight-no');
        }
        fetchSponsorship(company) {
            if (this.sponsorshipCache.has(company)) {
                return Promise.resolve(this.sponsorshipCache.get(company) || false);
            }
            return new Promise(resolve => {
                chrome.runtime.sendMessage({ type: 'checkCompany', company }, (res) => {
                    const sponsored = res?.sponsored ?? false;
                    this.sponsorshipCache.set(company, sponsored);
                    resolve(sponsored);
                });
            });
        }
    }
    // Initialize checker
    new SponsorshipChecker();
}
