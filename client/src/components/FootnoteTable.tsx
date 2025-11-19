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
    // Get all unique footnote IDs from the first column (source of truth)
    const sourceColumn = columns[0];
    const footnoteIds = sourceColumn ? sourceColumn.footnotes.map(f => f.id) : [];

    return (
        <div className="overflow-x-auto shadow-md sm:rounded-lg">
            <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3 sticky left-0 bg-gray-50 z-10 border-r">
                            ID
                        </th>
                        {columns.map((col, index) => (
                            <th key={col.id} scope="col" className={`px-6 py-3 min-w-[300px] ${index === 0 ? 'sticky left-[60px] bg-gray-50 z-10 border-r' : ''}`}>
                                {col.title}
                            </th>
                        ))}
                        <th scope="col" className="px-6 py-3 min-w-[200px]">
                            <div className="flex items-center justify-center">
                                {/* Placeholder for Add Column button in header if needed, or just empty */}
                                Actions
                            </div>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {footnoteIds.map((id) => {
                        return (
                            <tr key={id} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900 sticky left-0 bg-white border-r align-top">
                                    {id}
                                </td>
                                {columns.map((col, index) => {
                                    const footnote = col.footnotes.find(f => f.id === id);
                                    return (
                                        <td key={`${col.id}-${id}`} className={`px-6 py-4 ${index === 0 ? 'sticky left-[60px] bg-white border-r' : ''} align-top`}>
                                            {footnote ? (
                                                <div className="relative">
                                                    <div className="absolute -top-3 right-0 bg-gray-100 text-gray-500 text-[10px] px-1 rounded">
                                                        {footnote.segments?.length || 0} segs
                                                    </div>
                                                    <SegmentEditor
                                                        segments={footnote.segments}
                                                        readOnly={index === 0}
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
                                <td className="px-6 py-4 align-top">
                                    {/* Placeholder for row actions */}
                                </td>
                            </tr>
                        );
                    })}
                    {footnoteIds.length === 0 && (
                        <tr>
                            <td colSpan={columns.length + 2} className="px-6 py-4 text-center text-gray-400">
                                No footnotes found. Upload a document to start.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};
