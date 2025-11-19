import React, { useEffect, useRef } from 'react';

export interface TextSegmentPart {
    path: (string | number)[];
    text: string;
}

export interface TextSegment {
    text: string;
    parts: TextSegmentPart[];
}

interface SegmentEditorProps {
    segments: TextSegment[];
    readOnly?: boolean;
    onChange?: (index: number, newText: string) => void;
}

export const SegmentEditor: React.FC<SegmentEditorProps> = React.memo(({ segments = [], readOnly = false, onChange }) => {
    const textareaRefs = useRef<(HTMLTextAreaElement | null)[]>([]);

    useEffect(() => {
        textareaRefs.current = textareaRefs.current.slice(0, segments?.length || 0);
    }, [segments]);

    const adjustHeight = (el: HTMLTextAreaElement) => {
        el.style.height = 'auto';
        el.style.height = el.scrollHeight + 'px';
    };

    return (
        <div className="space-y-2">
            {segments.map((segment, index) => (
                <div key={index} className="flex items-start group">
                    <span className="text-xs text-gray-400 w-6 pt-2 select-none">{index + 1}</span>
                    <textarea
                        ref={el => {
                            textareaRefs.current[index] = el;
                            if (el) adjustHeight(el);
                        }}
                        value={segment.text}
                        readOnly={readOnly}
                        onChange={(e) => {
                            adjustHeight(e.target);
                            if (onChange) {
                                onChange(index, e.target.value);
                            }
                        }}
                        className={`
                            w-full p-2 text-sm rounded border resize-none overflow-hidden
                            ${readOnly
                                ? 'bg-gray-50 border-transparent text-gray-600'
                                : 'bg-white border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
                            }
                        `}
                        rows={1}
                    />
                </div>
            ))}
        </div>
    );
});
