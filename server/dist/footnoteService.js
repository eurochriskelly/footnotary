"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FootnoteService = void 0;
const adm_zip_1 = __importDefault(require("adm-zip"));
const xml2js_1 = require("xml2js");
class FootnoteService {
    extractFootnotes(buffer) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const zip = new adm_zip_1.default(buffer);
                const footnoteXml = zip.readAsText('word/footnotes.xml');
                if (!footnoteXml) {
                    return [];
                }
                const result = yield (0, xml2js_1.parseStringPromise)(footnoteXml);
                const footnotes = [];
                if (result['w:footnotes'] && result['w:footnotes']['w:footnote']) {
                    const rawFootnotes = result['w:footnotes']['w:footnote'];
                    for (const fn of rawFootnotes) {
                        // Filter out separator and continuation separator
                        if (fn['$']['w:type'] === 'separator' || fn['$']['w:type'] === 'continuationSeparator') {
                            continue;
                        }
                        const id = fn['$']['w:id'];
                        let fullText = '';
                        const segments = [];
                        // Helper to recursively extract segments with grouping
                        const extractSegments = (obj, currentPath) => {
                            // Handle w:r (runs) specifically for grouping
                            if (obj['w:r'] && Array.isArray(obj['w:r'])) {
                                console.log(`[Footnote ${id}] Starting new group for w:r elements.`);
                                let currentGroup = [];
                                obj['w:r'].forEach((r, index) => {
                                    const rPath = [...currentPath, 'w:r', index];
                                    // Check content
                                    const hasText = !!r['w:t'];
                                    // Stoppers that break the group
                                    const stoppers = ['w:fldChar', 'w:footnoteRef', 'w:instrText', 'w:br', 'w:tab', 'w:cr', 'w:sym', 'w:object', 'w:pict'];
                                    const hasStoppers = stoppers.some(s => r[s]);
                                    // Extract text content from this run
                                    let runText = '';
                                    if (r['w:t']) {
                                        const tArray = Array.isArray(r['w:t']) ? r['w:t'] : [r['w:t']];
                                        tArray.forEach((t) => {
                                            if (typeof t === 'string')
                                                runText += t;
                                            else if (t['_'])
                                                runText += t['_'];
                                        });
                                    }
                                    console.log(`[Footnote ${id}] Processing run ${index} (path: ${rPath.join('.')}). Text: "${runText}", HasStoppers: ${hasStoppers}, Raw Run:`, JSON.stringify(r));
                                    if (hasText && !hasStoppers) {
                                        // Pure text run - add to group
                                        console.log(`[Footnote ${id}] Adding run ${index} to current group. Current group size: ${currentGroup.length + 1}`);
                                        currentGroup.push({
                                            path: rPath,
                                            text: runText
                                        });
                                        fullText += runText;
                                    }
                                    else {
                                        // Break current group
                                        if (currentGroup.length > 0) {
                                            segments.push({
                                                text: currentGroup.map(p => p.text).join(''),
                                                parts: currentGroup
                                            });
                                            currentGroup = [];
                                        }
                                        // If this run has text (but also stoppers), add as separate segment
                                        if (runText) {
                                            segments.push({
                                                text: runText,
                                                parts: [{ path: rPath, text: runText }]
                                            });
                                            fullText += runText;
                                        }
                                    }
                                });
                                // Flush remaining group
                                if (currentGroup.length > 0) {
                                    segments.push({
                                        text: currentGroup.map(p => p.text).join(''),
                                        parts: currentGroup
                                    });
                                }
                            }
                            // Recurse into children (skipping w:r as we handled it)
                            Object.keys(obj).forEach(key => {
                                if (key !== 'w:r' && key !== '$' && typeof obj[key] === 'object') {
                                    if (Array.isArray(obj[key])) {
                                        obj[key].forEach((item, idx) => {
                                            extractSegments(item, [...currentPath, key, idx]);
                                        });
                                    }
                                    else {
                                        extractSegments(obj[key], [...currentPath, key]);
                                    }
                                }
                            });
                        };
                        extractSegments(fn, []);
                        if (id) {
                            footnotes.push({
                                id,
                                text: fullText.trim(),
                                content: fn,
                                segments
                            });
                        }
                    }
                }
                return footnotes;
            }
            catch (error) {
                console.error('Error extracting footnotes:', error);
                throw new Error('Failed to extract footnotes');
            }
        });
    }
}
exports.FootnoteService = FootnoteService;
