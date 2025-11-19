import React from 'react';

interface FootnotePreviewProps {
    content: any;
}

export const FootnotePreview: React.FC<FootnotePreviewProps> = React.memo(({ content }) => {
    if (!content) return null;

    const renderRun = (run: any, key: string) => {
        if (!run) return null;

        const rPr = run['w:rPr'] ? (Array.isArray(run['w:rPr']) ? run['w:rPr'][0] : run['w:rPr']) : {};
        const isBold = rPr && rPr['w:b'] !== undefined;
        const isItalic = rPr && rPr['w:i'] !== undefined;
        const isUnderline = rPr && rPr['w:u'] !== undefined;
        const isStrike = rPr && rPr['w:strike'] !== undefined;
        const vertAlign = rPr && rPr['w:vertAlign'] && rPr['w:vertAlign'][0] ? rPr['w:vertAlign'][0]['$']['w:val'] : null;

        let text = '';
        const elements: React.ReactNode[] = [];

        if (run['w:t']) {
            const tArray = Array.isArray(run['w:t']) ? run['w:t'] : [run['w:t']];
            tArray.forEach((t: any) => {
                if (typeof t === 'string') text += t;
                else if (t && t['_']) text += t['_'];
                else if (t && typeof t === 'object' && Object.keys(t).length === 1 && t['$']) {
                    // Handle empty tag with attributes like <w:t xml:space="preserve"/>
                    // It's effectively an empty string, but we processed it.
                }
            });
            elements.push(text);
        }

        if (run['w:br']) elements.push(<br key="br" />);
        if (run['w:tab']) elements.push(<span key="tab" className="inline-block w-8" />);

        // Render even if empty to ensure we don't miss structural things, 
        // but mostly we care about text.
        if (elements.length === 0 && !text) return null;

        const style: React.CSSProperties = {};
        if (isBold) style.fontWeight = 'bold';
        if (isItalic) style.fontStyle = 'italic';
        if (isUnderline) style.textDecoration = 'underline';
        if (isStrike) style.textDecoration = 'line-through';
        if (vertAlign === 'superscript') {
            style.verticalAlign = 'super';
            style.fontSize = '0.75em';
        }
        if (vertAlign === 'subscript') {
            style.verticalAlign = 'sub';
            style.fontSize = '0.75em';
        }

        return (
            <span key={key} style={style}>
                {elements.length > 0 ? elements : text}
            </span>
        );
    };

    const renderHyperlink = (h: any, key: string) => {
        const runs = h['w:r'] ? (Array.isArray(h['w:r']) ? h['w:r'] : [h['w:r']]) : [];
        return (
            <span key={key} className="text-blue-600 underline">
                {runs.map((r: any, i: number) => renderRun(r, `${key}-r-${i}`))}
            </span>
        );
    };

    const renderParagraph = (p: any, key: string) => {
        // Note: xml2js grouping means we lose the relative order of w:r and w:hyperlink.
        // We will render runs then hyperlinks. This is imperfect but better than missing content.
        const runs = p['w:r'] ? (Array.isArray(p['w:r']) ? p['w:r'] : [p['w:r']]) : [];
        const hyperlinks = p['w:hyperlink'] ? (Array.isArray(p['w:hyperlink']) ? p['w:hyperlink'] : [p['w:hyperlink']]) : [];

        return (
            <p key={key} className="mb-2 text-gray-800 leading-relaxed whitespace-pre-wrap">
                {runs.map((r: any, i: number) => renderRun(r, `${key}-r-${i}`))}
                {hyperlinks.map((h: any, i: number) => renderHyperlink(h, `${key}-h-${i}`))}
            </p>
        );
    };

    const paragraphs = content['w:p'] ? (Array.isArray(content['w:p']) ? content['w:p'] : [content['w:p']]) : [];

    return (
        <div className="mt-4 pt-3 border-t border-gray-100">
            <div className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-2">Preview</div>
            <div className="bg-white p-3 rounded border border-gray-200 shadow-sm font-serif text-sm">
                {paragraphs.length > 0 ? (
                    paragraphs.map((p: any, i: number) => renderParagraph(p, `p-${i}`))
                ) : (
                    <div className="text-gray-400 italic">No preview available</div>
                )}
            </div>
        </div>
    );
});
