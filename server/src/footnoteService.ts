import AdmZip from 'adm-zip';
import { parseStringPromise } from 'xml2js';

export interface TextSegmentPart {
    path: (string | number)[];
    text: string;
}

export interface TextSegment {
    text: string;
    parts: TextSegmentPart[];
}

export interface Footnote {
    id: string;
    text: string;
    content: any;
    segments: TextSegment[];
}

export class FootnoteService {
    async extractFootnotes(buffer: Buffer): Promise<Footnote[]> {
        try {
            const zip = new AdmZip(buffer);
            const footnoteXml = zip.readAsText('word/footnotes.xml');

            if (!footnoteXml) {
                return [];
            }

            const result = await parseStringPromise(footnoteXml);
            const footnotes: Footnote[] = [];

            if (result['w:footnotes'] && result['w:footnotes']['w:footnote']) {
                const rawFootnotes = result['w:footnotes']['w:footnote'];

                for (const fn of rawFootnotes) {
                    // Filter out separator and continuation separator
                    if (fn['$']['w:type'] === 'separator' || fn['$']['w:type'] === 'continuationSeparator') {
                        continue;
                    }

                    const id = fn['$']['w:id'];
                    let fullText = '';
                    const segments: TextSegment[] = [];

                    // Helper to recursively extract segments with grouping
                    const extractSegments = (obj: any, currentPath: (string | number)[]) => {
                        // Handle w:r (runs) specifically for grouping
                        if (obj['w:r'] && Array.isArray(obj['w:r'])) {
                            console.log(`[Footnote ${id}] Starting new group for w:r elements.`);
                            let currentGroup: TextSegmentPart[] = [];

                            obj['w:r'].forEach((r: any, index: number) => {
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
                                    tArray.forEach((t: any) => {
                                        if (typeof t === 'string') runText += t;
                                        else if (t['_']) runText += t['_'];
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
                                } else {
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
                                    obj[key].forEach((item: any, idx: number) => {
                                        extractSegments(item, [...currentPath, key, idx]);
                                    });
                                } else {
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
        } catch (error) {
            console.error('Error extracting footnotes:', error);
            throw new Error('Failed to extract footnotes');
        }
    }
}
