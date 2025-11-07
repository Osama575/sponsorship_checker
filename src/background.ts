type CheckMsg = { type: "checkCompany"; company: string };
type BadgeMsg = { type: "setBadge"; text: string };
type StatsMsg = { type: "getStats" };

interface Stats {
    totalChecks: number;
    cacheHits: number;
    exactMatches: number;
    fuzzyMatches: number;
    noMatches: number;
    registrySize: number;
}

// Optimized data structures for O(1) lookup
let sponsorshipSet = new Set<string>();        // Original names
let normalizedSet = new Set<string>();          // Normalized names for exact match
let normalizedToOriginal = new Map<string, string>();  // Map normalized -> original
let queryCache = new Map<string, boolean>();    // Cache results

// Statistics
let stats: Stats = {
    totalChecks: 0,
    cacheHits: 0,
    exactMatches: 0,
    fuzzyMatches: 0,
    noMatches: 0,
    registrySize: 0
};

// Enhanced normalization - more aggressive for better matching
function normalizeCompanyName(name: string): string {
    return name
        .normalize('NFKD')                         // Strip diacritics
        .replace(/\p{Diacritic}/gu, '')           // Remove combining marks
        .toLowerCase()
        .trim()
        // Remove content in parentheses/brackets and everything before "T/A" or "t/a"
        .replace(/\s*\([^)]*\)/g, '')
        .replace(/\s*\[[^\]]*\]/g, '')
        .replace(/.*\bt\/a\b\s*/i, '')            // Remove "trading as" prefix
        // Remove common suffixes
        .replace(/\b(ag|sa|kk|bv|srl|limited|ltd|corporation|corp|company|co|inc|incorporated|llc|llp|plc|group|holdings|international|intl|global|solutions|services|technologies|tech|systems|consulting|partners)\b/gi, '')
        // Remove special characters, numbers at start
        .replace(/^[^a-z]+/gi, '')                 // Remove leading non-letters
        .replace(/[.,;:!?'"\-_@£$€#*]/g, ' ')     // Replace punctuation with space
        .replace(/\s+/g, ' ')                      // Normalize spaces
        .trim();
}

// Levenshtein distance for fuzzy matching
function levenshteinDistance(a: string, b: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }

    return matrix[b.length][a.length];
}

// Similarity score (0 to 1)
function similarity(a: string, b: string): number {
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1.0;
    return 1.0 - levenshteinDistance(a, b) / maxLen;
}

// Optimized matching with multiple strategies
function isCompanySponsored(companyName: string): boolean {
    stats.totalChecks++;

    // Check cache first
    if (queryCache.has(companyName)) {
        stats.cacheHits++;
        return queryCache.get(companyName)!;
    }

    const norm = normalizeCompanyName(companyName);

    // Empty or too short
    if (norm.length < 3) {
        queryCache.set(companyName, false);
        stats.noMatches++;
        return false;
    }

    // Strategy 1: Exact match on normalized name (O(1))
    if (normalizedSet.has(norm)) {
        queryCache.set(companyName, true);
        stats.exactMatches++;
        console.log(`✓ Exact match: "${companyName}" -> "${normalizedToOriginal.get(norm)}"`);
        return true;
    }

    // Strategy 2: Substring matching (company contains or is contained)
    for (const sponsorNorm of normalizedSet) {
        if (sponsorNorm.length < 3) continue;

        // Check if one contains the other (both directions)
        if (norm.length >= 5 && sponsorNorm.includes(norm)) {
            const original = normalizedToOriginal.get(sponsorNorm)!;
            queryCache.set(companyName, true);
            stats.fuzzyMatches++;
            console.log(`✓ Substring match: "${companyName}" found in "${original}"`);
            return true;
        }

        if (sponsorNorm.length >= 5 && norm.includes(sponsorNorm)) {
            const original = normalizedToOriginal.get(sponsorNorm)!;
            queryCache.set(companyName, true);
            stats.fuzzyMatches++;
            console.log(`✓ Substring match: "${original}" found in "${companyName}"`);
            return true;
        }
    }

    // Strategy 3: Fuzzy matching with Levenshtein (only for similar lengths)
    const SIMILARITY_THRESHOLD = 0.85;
    for (const sponsorNorm of normalizedSet) {
        if (Math.abs(norm.length - sponsorNorm.length) > 5) continue;  // Skip very different lengths

        const sim = similarity(norm, sponsorNorm);
        if (sim >= SIMILARITY_THRESHOLD) {
            const original = normalizedToOriginal.get(sponsorNorm)!;
            queryCache.set(companyName, true);
            stats.fuzzyMatches++;
            console.log(`✓ Fuzzy match (${(sim * 100).toFixed(1)}%): "${companyName}" ~ "${original}"`);
            return true;
        }
    }

    // No match found
    queryCache.set(companyName, false);
    stats.noMatches++;
    console.log(`✗ No match: "${companyName}" (normalized: "${norm}")`);
    return false;
}

// Load sponsorship data
fetch(chrome.runtime.getURL("sponsorshipList.json"))
    .then((r) => r.json())
    .then((json: string[]) => {
        console.log(`Loading ${json.length} companies...`);

        // Build optimized data structures
        json.forEach((company) => {
            const trimmed = company.trim();
            if (!trimmed || trimmed.length < 2) return;

            sponsorshipSet.add(trimmed);
            const normalized = normalizeCompanyName(trimmed);

            if (normalized && normalized.length >= 2) {
                normalizedSet.add(normalized);
                normalizedToOriginal.set(normalized, trimmed);
            }
        });

        stats.registrySize = normalizedSet.size;
        console.log(`✓ Loaded ${sponsorshipSet.size} companies (${normalizedSet.size} unique normalized)`);
    })
    .catch((err) => {
        console.error("Failed to load sponsorshipList.json:", err);
    });

chrome.runtime.onMessage.addListener(
    (
        msg: CheckMsg | BadgeMsg | StatsMsg,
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
        } else if (msg.type === "getStats") {
            sendResponse(stats);
        }
        return true; // indicate async response
    }
);
