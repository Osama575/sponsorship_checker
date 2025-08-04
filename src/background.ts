type CheckMsg = { type: "checkCompany"; company: string };
type BadgeMsg = { type: "setBadge"; text: string };

let sponsorshipList: string[] = [];
let normalizedSponsorshipList: string[] = [];

// Function to normalize company names for better matching
function normalizeCompanyName(name: string): string {
    return name
        .toLowerCase()
        .trim()
        // Remove common company suffixes and legal designations
        .replace(/\s*\([^)]*\)/g, '') // Remove content in parentheses like "(UK)" or "(USA)"
        .replace(/\s*\[[^\]]*\]/g, '') // Remove content in brackets
        .replace(/\b(limited|ltd|corporation|corp|company|co|inc|incorporated|llc|llp|plc|group|holdings|international|intl|global|solutions|services|technologies|tech|systems|consulting|partners)\b/gi, '')
        // Remove punctuation and extra spaces
        .replace(/[.,;:!?'"]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

// Function to check if a company name matches any in the sponsorship list
function isCompanySponsored(companyName: string): boolean {
    const normalizedInput = normalizeCompanyName(companyName);

    // Skip very short or generic names
    if (normalizedInput.length < 4) {
        return false;
    }

    // First try exact match on normalized names
    if (normalizedSponsorshipList.includes(normalizedInput)) {
        return true;
    }

    // More conservative partial matching
    return normalizedSponsorshipList.some(sponsorCompany => {
        // Skip very short names to avoid false positives
        if (sponsorCompany.length < 4) {
            return false;
        }

        // For partial matching, require longer overlap and check both directions more carefully
        const minOverlap = Math.min(normalizedInput.length, sponsorCompany.length) * 0.7; // 70% overlap required

        // Check if the shorter name is contained in the longer name (more conservative)
        if (normalizedInput.length <= sponsorCompany.length) {
            // Input name should be substantially contained in sponsor name
            return sponsorCompany.includes(normalizedInput) && normalizedInput.length >= 5;
        } else {
            // Sponsor name should be substantially contained in input name  
            return normalizedInput.includes(sponsorCompany) && sponsorCompany.length >= 5;
        }
    });
}

fetch(chrome.runtime.getURL("sponsorshipList.json"))
    .then((r) => r.json())
    .then((json: string[]) => {
        sponsorshipList = json;
        // Create normalized versions for matching
        normalizedSponsorshipList = json.map(normalizeCompanyName);
        console.log(`Loaded ${sponsorshipList.length} companies for sponsorship checking`);
    });

chrome.runtime.onMessage.addListener(
    (
        msg: CheckMsg | BadgeMsg,
        _sender: chrome.runtime.MessageSender,
        sendResponse: (resp: unknown) => void
    ) => {
        if (msg.type === "checkCompany") {
            const found = isCompanySponsored(msg.company);
            console.log(`Checking "${msg.company}" -> ${found ? 'SPONSORS' : 'NO SPONSORSHIP'}`);
            sendResponse({ sponsored: found });
        } else if (msg.type === "setBadge") {
            chrome.action.setBadgeText({ text: msg.text });
            chrome.action.setBadgeBackgroundColor({ color: "#0078D4" });
        }
        return true; // indicate async response
    }
);
