import { useState, useMemo } from 'react';
import { FileUpload } from './components/FileUpload';
import { FootnoteTable } from './components/FootnoteTable';
import type { ColumnData, Footnote } from './components/FootnoteTable';
import './index.css';

function App() {
    const [columns, setColumns] = useState<ColumnData[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTargetIndex, setActiveTargetIndex] = useState(0);

    const uploadFile = async (file: File): Promise<Footnote[]> => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('http://localhost:3000/api/upload', {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error('Upload failed');
        }

        const data = await response.json();
        return data.footnotes;
    };

    const handleSourceUpload = async (file: File) => {
        setIsLoading(true);
        setError(null);
        try {
            const footnotes = await uploadFile(file);
            setColumns([{
                id: 'source',
                title: file.name,
                footnotes
            }]);
        } catch (err) {
            setError('Failed to upload source document');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddColumn = async (file: File) => {
        setIsLoading(true);
        setError(null);
        try {
            const footnotes = await uploadFile(file);
            setColumns(prev => [...prev, {
                id: `copy-${prev.length}`,
                title: file.name,
                footnotes
            }]);
        } catch (err) {
            setError('Failed to upload copy document');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopySourceAsTarget = () => {
        if (columns.length === 0) return;

        const sourceColumn = columns[0];
        // Deep copy the footnotes to avoid reference issues
        const copiedFootnotes = JSON.parse(JSON.stringify(sourceColumn.footnotes));

        setColumns(prev => [...prev, {
            id: `copy-${prev.length}`,
            title: `${sourceColumn.title} (copy)`,
            footnotes: copiedFootnotes
        }]);
    };

    const handleUpdateFootnote = (columnId: string, footnoteId: string, segmentIndex: number, newText: string) => {
        setColumns(prevColumns => prevColumns.map(col => {
            if (col.id !== columnId) return col;

            return {
                ...col,
                footnotes: col.footnotes.map(fn => {
                    if (fn.id !== footnoteId) return fn;

                    const newSegments = [...(fn.segments || [])];
                    if (newSegments[segmentIndex]) {
                        newSegments[segmentIndex] = {
                            ...newSegments[segmentIndex],
                            text: newText
                        };
                    }

                    // Update content for preview
                    let newContent = JSON.parse(JSON.stringify(fn.content));

                    newSegments.forEach(seg => {
                        if (!seg.parts || seg.parts.length === 0) return;

                        seg.parts.forEach((part: any, partIndex: number) => {
                            let current = newContent;
                            for (let i = 0; i < part.path.length - 1; i++) {
                                const key = part.path[i];
                                if (current[key] === undefined) {
                                    current = null;
                                    break;
                                }
                                current = current[key];
                            }

                            if (current) {
                                const lastKey = part.path[part.path.length - 1];
                                const run = current[lastKey];

                                if (run) {
                                    if (partIndex === 0) {
                                        // Update the text content of the first run in the segment
                                        // We try to preserve the object structure if it exists (e.g. for xml:space)
                                        if (run['w:t'] && Array.isArray(run['w:t'])) {
                                            // If it's an array, replace the first item or clear others? 
                                            // Simpler: just replace w:t with the string, or an object if we want to be fancy.
                                            // For preview purposes, a string is sufficient and handled by FootnotePreview.
                                            run['w:t'] = seg.text;
                                        } else if (typeof run['w:t'] === 'object' && run['w:t'] !== null) {
                                            if (run['w:t']['_']) {
                                                run['w:t']['_'] = seg.text;
                                            } else {
                                                // Fallback if structure is weird, just overwrite
                                                run['w:t'] = seg.text;
                                            }
                                        } else {
                                            run['w:t'] = seg.text;
                                        }
                                    } else {
                                        // Clear text from subsequent runs that were merged into this segment
                                        if (typeof run['w:t'] === 'object' && run['w:t'] !== null && run['w:t']['_']) {
                                            run['w:t']['_'] = "";
                                        } else {
                                            run['w:t'] = "";
                                        }
                                    }
                                }
                            }
                        });
                    });

                    return {
                        ...fn,
                        segments: newSegments,
                        content: newContent
                    };
                })
            };
        }));
    };

    const handleUpdateStatus = (columnId: string, footnoteId: string, status: any) => {
        setColumns(prevColumns => prevColumns.map(col => {
            if (col.id !== columnId) return col;

            return {
                ...col,
                footnotes: col.footnotes.map(fn => {
                    if (fn.id !== footnoteId) return fn;
                    return { ...fn, status };
                })
            };
        }));
    };

    // Calculate progress statistics
    const progressStats = useMemo(() => {
        if (columns.length === 0) return null;

        const targetColumns = columns.slice(1);
        if (targetColumns.length === 0) return null;

        const activeColumn = targetColumns[Math.min(activeTargetIndex, targetColumns.length - 1)];
        if (!activeColumn) return null;

        const total = activeColumn.footnotes.length;
        const submitted = activeColumn.footnotes.filter(f => f.status === 'submitted').length;
        const deferred = activeColumn.footnotes.filter(f => f.status === 'deferred').length;
        const percentage = total > 0 ? Math.round((submitted / total) * 100) : 0;

        return { total, submitted, deferred, percentage };
    }, [columns, activeTargetIndex]);

    return (
        <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
            {error && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded shadow-lg" role="alert">
                    <span className="block sm:inline">{error}</span>
                    <button onClick={() => setError(null)} className="ml-4 font-bold text-red-700 hover:text-red-900">&times;</button>
                </div>
            )}

            {columns.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8">
                    <div className="max-w-xl w-full bg-white p-8 rounded-xl shadow-md">
                        <div className="text-center mb-8">
                            <h1 className="text-4xl font-bold text-gray-900 mb-2">Footnotary</h1>
                            <p className="text-gray-600">Extract and compare footnotes from Word documents</p>
                        </div>
                        <h2 className="text-xl font-semibold mb-4 text-center">Start by uploading a source document</h2>
                        <FileUpload onUpload={handleSourceUpload} label="Upload Source Document" disabled={isLoading} />
                        {isLoading && <p className="text-center mt-4 text-blue-500">Processing...</p>}
                    </div>
                </div>
            ) : (
                <>
                    <header className="flex-none bg-white border-b shadow-sm px-6 py-4 flex justify-between items-center z-40">
                        <div className="flex items-center gap-4">
                            <h1 className="text-2xl font-bold text-gray-900">Footnotary</h1>
                            <div className="h-6 w-px bg-gray-300"></div>
                            <h2 className="text-lg font-semibold text-gray-700">Comparison View</h2>
                            {progressStats && (
                                <>
                                    <div className="h-6 w-px bg-gray-300"></div>
                                    <div className="flex items-center gap-3 text-sm">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-gray-600">Progress:</span>
                                            <span className="font-bold text-green-600">{progressStats.submitted}</span>
                                            <span className="text-gray-400">/</span>
                                            <span className="font-semibold text-gray-700">{progressStats.total}</span>
                                            <span className="ml-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-semibold">
                                                {progressStats.percentage}%
                                            </span>
                                        </div>
                                        <div className="h-4 w-px bg-gray-300"></div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-gray-600">Deferred:</span>
                                            <span className="font-semibold text-blue-600">{progressStats.deferred}</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <div
                                className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors cursor-pointer w-64"
                                onClick={() => !isLoading && handleCopySourceAsTarget()}
                            >
                                <span className="text-gray-600 font-medium">Target from source</span>
                                <span className="text-xs text-gray-400">(click to copy source)</span>
                            </div>
                            <div
                                className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors cursor-pointer w-64"
                                onClick={() => !isLoading && document.getElementById('target-upload-input')?.click()}
                            >
                                <input
                                    id="target-upload-input"
                                    type="file"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            handleAddColumn(file);
                                        }
                                        e.target.value = '';
                                    }}
                                    accept=".docx"
                                    className="hidden"
                                    disabled={isLoading}
                                />
                                <span className="text-gray-600 font-medium">Upload target</span>
                                <span className="text-xs text-gray-400">(click to upload .docx)</span>
                            </div>
                            <button
                                onClick={() => setColumns([])}
                                className="text-sm text-red-500 hover:text-red-700 underline whitespace-nowrap px-2"
                            >
                                Reset All
                            </button>
                        </div>
                    </header>

                    <main className="flex-1 overflow-hidden p-6 relative">
                        {isLoading && (
                            <div className="absolute inset-0 bg-white/50 z-50 flex items-center justify-center backdrop-blur-sm">
                                <div className="bg-white px-6 py-4 rounded-lg shadow-lg border">Processing...</div>
                            </div>
                        )}
                        <FootnoteTable
                            columns={columns}
                            onUpdateFootnote={handleUpdateFootnote}
                            onUpdateStatus={handleUpdateStatus}
                            activeTargetIndex={activeTargetIndex}
                            onActiveTargetIndexChange={setActiveTargetIndex}
                        />
                    </main>
                </>
            )}
        </div>
    );
}

export default App;
