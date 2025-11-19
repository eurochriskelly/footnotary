import React from 'react';
import { SegmentEditor, type TextSegment } from './SegmentEditor';
import { FootnotePreview } from './FootnotePreview';

export type FootnoteStatus = 'active' | 'submitted' | 'deferred';

export interface Footnote {
    id: string;
    text: string;
    content: any;
    segments: TextSegment[];
    status?: FootnoteStatus;
}

export interface ColumnData {
    id: string;
    title: string;
    footnotes: Footnote[];
}

interface FootnoteTableProps {
    columns: ColumnData[];
    onUpdateFootnote: (columnId: string, footnoteId: string, segmentIndex: number, newText: string) => void;
    onUpdateStatus: (columnId: string, footnoteId: string, status: FootnoteStatus) => void;
    activeTargetIndex: number;
    onActiveTargetIndexChange: (index: number) => void;
}

interface FilterState {
    query: string;
    matchStart: boolean;
    matchEnd: boolean;
}

export const FootnoteTable: React.FC<FootnoteTableProps> = ({
    columns,
    onUpdateFootnote,
    onUpdateStatus,
    activeTargetIndex,
    onActiveTargetIndexChange
}) => {
    const [editingRowId, setEditingRowId] = React.useState<string | null>(null);
    const [scrollTop, setScrollTop] = React.useState(0);
    const [filters, setFilters] = React.useState<Record<string, FilterState>>({});
    const [searchOpenColId, setSearchOpenColId] = React.useState<string | null>(null);
    const containerRef = React.useRef<HTMLDivElement>(null);

    // Get all unique footnote IDs from the first column (source of truth)
    const sourceColumn = columns[0];
    const footnoteIds = React.useMemo(() => sourceColumn ? sourceColumn.footnotes.map(f => f.id) : [], [sourceColumn]);

    // Filter logic
    const filteredFootnoteIds = React.useMemo(() => {
        let ids = footnoteIds;

        Object.entries(filters).forEach(([colId, filter]) => {
            if (!filter.query) return;

            const column = columns.find(c => c.id === colId);
            if (!column) return;

            ids = ids.filter(id => {
                const footnote = column.footnotes.find(f => f.id === id);
                if (!footnote) return false;

                const query = filter.query.toLowerCase().trim();
                if (!query) return true;

                // Check if ANY segment matches the criteria
                // This allows finding "pp." even if it's not the very first characters of the footnote (e.g. after a number)
                return footnote.segments.some(seg => {
                    const text = seg.text.toLowerCase().trim();
                    if (!text) return false;

                    if (filter.matchStart && filter.matchEnd) {
                        return text === query;
                    } else if (filter.matchStart) {
                        return text.startsWith(query);
                    } else if (filter.matchEnd) {
                        return text.endsWith(query);
                    } else {
                        return text.includes(query);
                    }
                });
            });
        });

        return ids;
    }, [footnoteIds, columns, filters]);

    const targetColumns = columns.slice(1);
    const safeActiveIndex = targetColumns.length > 0
        ? Math.min(activeTargetIndex, targetColumns.length - 1)
        : 0;

    const visibleColumns = [sourceColumn];
    const activeTargetColumn = targetColumns[safeActiveIndex];
    if (targetColumns.length > 0) {
        visibleColumns.push(activeTargetColumn);
    }

    // Virtualization logic with variable row heights
    const ACTIVE_ROW_HEIGHT = 250;
    const COLLAPSED_ROW_HEIGHT = 60;
    const OVERSCAN = 2;
    const containerHeight = containerRef.current?.clientHeight || 800;

    // Calculate heights and positions
    const rowConfig = React.useMemo(() => {
        let currentTop = 0;
        const items = filteredFootnoteIds.map(id => {
            const targetFn = activeTargetColumn?.footnotes.find(f => f.id === id);
            const status = targetFn?.status || 'active';
            const height = status === 'active' ? ACTIVE_ROW_HEIGHT : COLLAPSED_ROW_HEIGHT;
            const top = currentTop;
            currentTop += height;
            return { id, status, height, top };
        });
        return { items, totalHeight: currentTop };
    }, [filteredFootnoteIds, activeTargetColumn]);

    // Find visible range
    const startIndex = React.useMemo(() => {
        const index = rowConfig.items.findIndex(item => item.top + item.height > scrollTop);
        return Math.max(0, index - OVERSCAN);
    }, [rowConfig.items, scrollTop]);

    const endIndex = React.useMemo(() => {
        const index = rowConfig.items.findIndex(item => item.top > scrollTop + containerHeight);
        return index === -1 ? rowConfig.items.length : Math.min(rowConfig.items.length, index + OVERSCAN);
    }, [rowConfig.items, scrollTop, containerHeight]);

    const visibleItems = rowConfig.items.slice(startIndex, endIndex);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        setScrollTop(e.currentTarget.scrollTop);
    };

    const toggleFilter = (colId: string, updates: Partial<FilterState>) => {
        setFilters(prev => {
            const current = prev[colId] || { query: '', matchStart: false, matchEnd: false };
            return {
                ...prev,
                [colId]: { ...current, ...updates }
            };
        });
    };

    return (
        <div className="h-full flex flex-col shadow-md sm:rounded-lg border border-gray-200 bg-white">
            {/* Fixed Header */}
            <div className="flex-none overflow-hidden">
                <table className="w-full text-sm text-left text-gray-500" style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                        <col style={{ width: '60px' }} />
                        {visibleColumns.map((col) => (
                            <col key={col.id} style={{ width: 'calc((100% - 60px) / 2)' }} />
                        ))}
                    </colgroup>
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3 bg-gray-50 border-r border-b shadow-sm w-[60px]">
                                ID
                            </th>
                            {visibleColumns.map((col, index) => {
                                const isSearchOpen = searchOpenColId === col.id;
                                const filter = filters[col.id] || { query: '', matchStart: false, matchEnd: false };
                                const hasActiveFilter = !!filter.query;
                                const isSourceColumn = index === 0;

                                return (
                                    <th key={col.id} scope="col" className={`px-6 py-3 min-w-[300px] border-b shadow-sm ${index === 0 ? 'border-r-2 border-r-gray-300' : ''} ${isSourceColumn ? 'bg-gray-200' : 'bg-gray-50'}`}>
                                        {isSearchOpen ? (
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => toggleFilter(col.id, { matchStart: !filter.matchStart })}
                                                    className={`p-1 rounded border ${filter.matchStart ? 'bg-blue-100 border-blue-300 text-blue-700' : 'bg-white border-gray-300 text-gray-400'}`}
                                                    title="Match Start"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                        <path fillRule="evenodd" d="M3 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1zm7.707 3.293a1 1 0 010 1.414L9.414 9H17a1 1 0 110 2H9.414l1.293 1.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                                <input
                                                    type="text"
                                                    value={filter.query}
                                                    onChange={(e) => toggleFilter(col.id, { query: e.target.value })}
                                                    placeholder="Filter..."
                                                    className="flex-1 min-w-[80px] px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                                                    autoFocus
                                                />
                                                <button
                                                    onClick={() => toggleFilter(col.id, { matchEnd: !filter.matchEnd })}
                                                    className={`p-1 rounded border ${filter.matchEnd ? 'bg-blue-100 border-blue-300 text-blue-700' : 'bg-white border-gray-300 text-gray-400'}`}
                                                    title="Match End"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                        <path fillRule="evenodd" d="M17 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1zM9.293 6.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L10.586 11H3a1 1 0 110-2h7.586L9.293 7.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => setSearchOpenColId(null)}
                                                    className="p-1 text-gray-400 hover:text-gray-600"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-between gap-2">
                                                {index === 0 ? (
                                                    <div className="flex items-center gap-2">
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-gray-500">
                                                            <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
                                                        </svg>
                                                        <span className="font-semibold text-gray-600">SOURCE:</span>
                                                        <span className="text-gray-700">{col.title}</span>
                                                        <span className="text-[10px] text-gray-500 italic ml-1 bg-gray-300/50 px-2 py-0.5 rounded">(read-only)</span>
                                                        <button
                                                            onClick={() => setSearchOpenColId(col.id)}
                                                            className={`p-1 rounded hover:bg-gray-200 ${hasActiveFilter ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center justify-between gap-2 w-full">
                                                        <div className="flex items-center gap-2 flex-1">
                                                            <span className="font-semibold text-gray-500">TARGET:</span>
                                                            <div className="truncate max-w-[200px]" title={col.title}>{col.title}</div>
                                                            <button
                                                                onClick={() => setSearchOpenColId(col.id)}
                                                                className={`p-1 rounded hover:bg-gray-200 ${hasActiveFilter ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                        {(() => {
                                                            const total = col.footnotes.length;
                                                            const submitted = col.footnotes.filter(f => f.status === 'submitted').length;
                                                            const deferred = col.footnotes.filter(f => f.status === 'deferred').length;
                                                            const percentage = total > 0 ? Math.round((submitted / total) * 100) : 0;

                                                            return (
                                                                <div className="flex items-center gap-2 text-[10px]">
                                                                    <div className="flex items-center gap-1">
                                                                        <span className="font-bold text-green-600">{submitted}</span>
                                                                        <span className="text-gray-400">/</span>
                                                                        <span className="font-semibold text-gray-700">{total}</span>
                                                                        <span className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full font-semibold">
                                                                            {percentage}%
                                                                        </span>
                                                                    </div>
                                                                    <div className="h-3 w-px bg-gray-300"></div>
                                                                    <div className="flex items-center gap-1">
                                                                        <span className="text-gray-600">Def:</span>
                                                                        <span className="font-semibold text-blue-600">{deferred}</span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })()}
                                                        <div className="flex items-center gap-1 ml-2">
                                                            <button
                                                                onClick={() => onActiveTargetIndexChange(Math.max(0, activeTargetIndex - 1))}
                                                                disabled={safeActiveIndex === 0}
                                                                className="p-1 hover:bg-gray-200 rounded disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                                                                </svg>
                                                            </button>
                                                            <div className="text-[11px] font-normal text-gray-500 normal-case px-1.5 leading-tight">
                                                                {safeActiveIndex + 1}/{targetColumns.length}
                                                            </div>
                                                            <button
                                                                onClick={() => onActiveTargetIndexChange(Math.min(targetColumns.length - 1, activeTargetIndex + 1))}
                                                                disabled={safeActiveIndex === targetColumns.length - 1}
                                                                className="p-1 hover:bg-gray-200 rounded disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                </table>
            </div>

            {/* Scrollable Body */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-auto"
            >
                <div style={{ height: rowConfig.totalHeight, position: 'relative' }}>
                    <table className="w-full text-sm text-left text-gray-500 absolute top-0 left-0" style={{ tableLayout: 'fixed', transform: `translateY(${rowConfig.items[startIndex]?.top || 0}px)` }}>
                        <colgroup>
                            <col style={{ width: '60px' }} />
                            {visibleColumns.map((col) => (
                                <col key={col.id} style={{ width: 'calc((100% - 60px) / 2)' }} />
                            ))}
                        </colgroup>
                        <tbody>
                            {visibleItems.map(({ id, status }) => {
                                const isEditing = editingRowId === id;
                                const isCollapsed = status !== 'active';

                                // Determine row background
                                let rowBg = 'bg-white';
                                if (status === 'submitted') rowBg = 'bg-green-50';
                                else if (status === 'deferred') rowBg = 'bg-blue-50';
                                else if (isEditing) rowBg = 'bg-blue-50/30';

                                return (
                                    <tr key={id} className={`border-b hover:bg-gray-50 ${rowBg}`} style={{ height: isCollapsed ? COLLAPSED_ROW_HEIGHT : 'auto' }}>
                                        <td className={`px-6 py-4 font-medium text-gray-900 border-r align-top w-[60px] ${rowBg}`}>
                                            {id}
                                        </td>
                                        {visibleColumns.map((col, index) => {
                                            const footnote = col.footnotes.find(f => f.id === id);
                                            const isTargetColumn = index > 0;
                                            const isEditable = isTargetColumn && isEditing && !isCollapsed;

                                            return (
                                                <td
                                                    key={`${col.id}-${id}`}
                                                    className={`px-6 py-4 ${index === 0 ? 'border-r-2 border-r-gray-300 bg-gray-100' : ''} align-top ${index === 0 ? '' : rowBg} ${isTargetColumn && !isEditing && !isCollapsed ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                                                    onClick={() => {
                                                        if (isTargetColumn && !isEditing && !isCollapsed) {
                                                            setEditingRowId(id);
                                                        }
                                                    }}
                                                >
                                                    {footnote ? (
                                                        isCollapsed ? (
                                                            <div className="flex items-center justify-between h-full">
                                                                <div className={`truncate max-w-xl italic ${isTargetColumn ? 'text-gray-700' : 'text-gray-500'}`}>
                                                                    {footnote.text}
                                                                </div>
                                                                {isTargetColumn && (
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={`text-xs px-2 py-1 rounded font-medium uppercase ${status === 'submitted' ? 'bg-green-200 text-green-800' : 'bg-blue-200 text-blue-800'}`}>
                                                                            {status}
                                                                        </span>
                                                                        <button
                                                                            onClick={() => onUpdateStatus(col.id, id, 'active')}
                                                                            className="text-xs text-gray-500 hover:text-gray-900 underline"
                                                                        >
                                                                            Edit
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="relative">
                                                                <div className="absolute -top-3 right-0 flex items-center gap-2">
                                                                    <span className="bg-gray-100 text-gray-500 text-[10px] px-1 rounded">
                                                                        {footnote.segments?.length || 0} segs
                                                                    </span>
                                                                    {isEditable && (
                                                                        <>
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    onUpdateStatus(col.id, id, 'submitted');
                                                                                    setEditingRowId(null);
                                                                                }}
                                                                                className="bg-green-600 text-white hover:bg-green-700 text-xs px-2 py-0.5 rounded font-medium transition-colors shadow-sm"
                                                                                title="Submit"
                                                                            >
                                                                                Submit
                                                                            </button>
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    onUpdateStatus(col.id, id, 'deferred');
                                                                                    setEditingRowId(null);
                                                                                }}
                                                                                className="bg-blue-100 text-blue-700 hover:bg-blue-200 text-xs px-2 py-0.5 rounded border border-blue-200 font-medium transition-colors"
                                                                                title="Defer"
                                                                            >
                                                                                Defer
                                                                            </button>
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    setEditingRowId(null);
                                                                                }}
                                                                                className="text-gray-400 hover:text-gray-600 text-xs px-1"
                                                                                title="Cancel Edit"
                                                                            >
                                                                                ✕
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                </div>
                                                                <SegmentEditor
                                                                    segments={footnote.segments}
                                                                    readOnly={!isEditable}
                                                                    onChange={(segIndex, newText) => onUpdateFootnote(col.id, id, segIndex, newText)}
                                                                />
                                                                <FootnotePreview content={footnote.content} />
                                                            </div>
                                                        )
                                                    ) : (
                                                        <span className="text-red-300 italic">Missing</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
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
            </div>
        </div>
    );
};
