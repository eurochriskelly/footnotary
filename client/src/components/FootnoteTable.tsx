import React from 'react';
import { SegmentEditor, type TextSegment } from './SegmentEditor';
import { FootnotePreview } from './FootnotePreview';

export interface Footnote {
    id: string;
    text: string;
    content: any;
    segments: TextSegment[];
}

export interface ColumnData {
    id: string;
    title: string;
    footnotes: Footnote[];
}

interface FootnoteTableProps {
    columns: ColumnData[];
    onUpdateFootnote: (columnId: string, footnoteId: string, segmentIndex: number, newText: string) => void;
}

export const FootnoteTable: React.FC<FootnoteTableProps> = ({ columns, onUpdateFootnote }) => {
    const [activeTargetIndex, setActiveTargetIndex] = React.useState(0);
    const [editingRowId, setEditingRowId] = React.useState<string | null>(null);
    const [scrollTop, setScrollTop] = React.useState(0);
    const containerRef = React.useRef<HTMLDivElement>(null);

    // Get all unique footnote IDs from the first column (source of truth)
    const sourceColumn = columns[0];
    const footnoteIds = sourceColumn ? sourceColumn.footnotes.map(f => f.id) : [];

    const targetColumns = columns.slice(1);
    const safeActiveIndex = targetColumns.length > 0
        ? Math.min(activeTargetIndex, targetColumns.length - 1)
        : 0;

    const visibleColumns = [sourceColumn];
    if (targetColumns.length > 0) {
        visibleColumns.push(targetColumns[safeActiveIndex]);
    }

    // Virtualization logic
    const ESTIMATED_ROW_HEIGHT = 250;
    const OVERSCAN = 5;
    const containerHeight = containerRef.current?.clientHeight || 800;

    const totalCount = footnoteIds.length;
    const startIndex = Math.max(0, Math.floor(scrollTop / ESTIMATED_ROW_HEIGHT) - OVERSCAN);
    const endIndex = Math.min(totalCount, Math.ceil((scrollTop + containerHeight) / ESTIMATED_ROW_HEIGHT) + OVERSCAN);

    const visibleFootnoteIds = footnoteIds.slice(startIndex, endIndex);
    const topSpacerHeight = startIndex * ESTIMATED_ROW_HEIGHT;
    const bottomSpacerHeight = Math.max(0, (totalCount - endIndex) * ESTIMATED_ROW_HEIGHT);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        setScrollTop(e.currentTarget.scrollTop);
    };

    return (
        <div
            ref={containerRef}
            onScroll={handleScroll}
            className="h-full overflow-auto shadow-md sm:rounded-lg border border-gray-200 bg-white"
        >
            <table className="w-full text-sm text-left text-gray-500 relative">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3 sticky left-0 top-0 bg-gray-50 z-30 border-r border-b shadow-sm w-[60px]">
                            ID
                        </th>
                        {visibleColumns.map((col, index) => (
                            <th key={col.id} scope="col" className={`px-6 py-3 min-w-[300px] sticky top-0 border-b shadow-sm ${index === 0 ? 'left-[60px] z-30 border-r' : 'z-20'} bg-gray-50`}>
                                {index === 0 ? (
                                    col.title
                                ) : (
                                    <div className="flex items-center justify-between gap-2">
                                        <button
                                            onClick={() => setActiveTargetIndex(prev => Math.max(0, prev - 1))}
                                            disabled={safeActiveIndex === 0}
                                            className="p-1 hover:bg-gray-200 rounded disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
                                            title="Previous Column"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                                            </svg>
                                        </button>
                                        <div className="text-center flex-1">
                                            <div className="truncate max-w-[200px] mx-auto" title={col.title}>{col.title}</div>
                                            <div className="text-[10px] font-normal text-gray-500 normal-case mt-0.5">
                                                {safeActiveIndex + 1} of {targetColumns.length}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setActiveTargetIndex(prev => Math.min(targetColumns.length - 1, prev + 1))}
                                            disabled={safeActiveIndex === targetColumns.length - 1}
                                            className="p-1 hover:bg-gray-200 rounded disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
                                            title="Next Column"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                            </svg>
                                        </button>
                                    </div>
                                )}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {topSpacerHeight > 0 && (
                        <tr>
                            <td colSpan={visibleColumns.length + 1} style={{ height: topSpacerHeight }} />
                        </tr>
                    )}
                    {visibleFootnoteIds.map((id) => {
                        const isEditing = editingRowId === id;
                        return (
                            <tr key={id} className={`border-b hover:bg-gray-50 ${isEditing ? 'bg-blue-50/30' : 'bg-white'}`}>
                                <td className={`px-6 py-4 font-medium text-gray-900 sticky left-0 border-r align-top w-[60px] ${isEditing ? 'bg-blue-50/30' : 'bg-white'}`}>
                                    {id}
                                </td>
                                {visibleColumns.map((col, index) => {
                                    const footnote = col.footnotes.find(f => f.id === id);
                                    const isTargetColumn = index > 0;
                                    // Editable only if it's a target column AND we are editing this row
                                    const isEditable = isTargetColumn && isEditing;

                                    return (
                                        <td
                                            key={`${col.id}-${id}`}
                                            className={`px-6 py-4 ${index === 0 ? 'sticky left-[60px] border-r' : ''} align-top ${index === 0 ? 'bg-white' : (isEditing ? 'bg-blue-50/30' : 'bg-white')} ${isTargetColumn && !isEditing ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                                            onClick={() => {
                                                if (isTargetColumn && !isEditing) {
                                                    setEditingRowId(id);
                                                }
                                            }}
                                        >
                                            {footnote ? (
                                                <div className="relative">
                                                    <div className="absolute -top-3 right-0 flex items-center gap-2">
                                                        <span className="bg-gray-100 text-gray-500 text-[10px] px-1 rounded">
                                                            {footnote.segments?.length || 0} segs
                                                        </span>
                                                        {isEditable && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation(); // Prevent triggering the parent td's onClick
                                                                    setEditingRowId(null);
                                                                }}
                                                                className="bg-green-100 text-green-700 hover:bg-green-200 text-xs px-2 py-0.5 rounded border border-green-200 font-medium transition-colors"
                                                                title="Done Editing"
                                                            >
                                                                Done
                                                            </button>
                                                        )}
                                                    </div>
                                                    <SegmentEditor
                                                        segments={footnote.segments}
                                                        readOnly={!isEditable}
                                                        onChange={(segIndex, newText) => onUpdateFootnote(col.id, id, segIndex, newText)}
                                                    />
                                                    <FootnotePreview content={footnote.content} />
                                                </div>
                                            ) : (
                                                <span className="text-red-300 italic">Missing</span>
                                            )}
                                        </td>
                                    );
                                })}
                            </tr>
                        );
                    })}
                    {bottomSpacerHeight > 0 && (
                        <tr>
                            <td colSpan={visibleColumns.length + 1} style={{ height: bottomSpacerHeight }} />
                        </tr>
                    )}
                    {footnoteIds.length === 0 && (
                        <tr>
                            <td colSpan={visibleColumns.length + 1} className="px-6 py-4 text-center text-gray-400">
                                No footnotes found. Upload a document to start.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};
