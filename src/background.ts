type CheckMsg = { type: "checkCompany"; company: string };
type BadgeMsg = { type: "setBadge"; text: string };

let sponsorshipList: string[] = [];
let normalizedSponsorshipList: string[] = [];

// Enhanced normalization with better diacritic handling
function normalizeCompanyName(name: string): string {
    return name
        .normalize('NFKD')                         // Strip diacritics
        .replace(/\p{Diacritic}/gu, '')           // Remove combining marks
        .toLowerCase()
        .trim()
        // Remove content in parentheses/brackets
        .replace(/\s*\([^)]*\)/g, '')
        .replace(/\s*\[[^\]]*\]/g, '')
        // Remove common suffixes (expanded list)
        .replace(/\b(ag|sa|kk|bv|srl|limited|ltd|corporation|corp|company|co|inc|incorporated|llc|llp|plc|group|holdings|international|intl|global|solutions|services|technologies|tech|systems|consulting|partners)\b/gi, '')
        // Remove punctuation & extra spaces
        .replace(/[.,;:!?'"\-]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

// Check function remains unchanged
function isCompanySponsored(companyName: string): boolean {
    const norm = normalizeCompanyName(companyName);
    if (norm.length < 4) return false;
    if (normalizedSponsorshipList.includes(norm)) return true;
    return normalizedSponsorshipList.some(sponsor => {
        if (sponsor.length < 4) return false;
        const minOverlap = Math.min(norm.length, sponsor.length) * 0.7;
        if (norm.length <= sponsor.length) {
            return sponsor.includes(norm) && norm.length >= 5;
        } else {
            return norm.includes(sponsor) && sponsor.length >= 5;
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
