import { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { FootnoteTable } from './components/FootnoteTable';
import type { ColumnData, Footnote } from './components/FootnoteTable';
import './index.css';

function App() {
    const [columns, setColumns] = useState<ColumnData[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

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

                    return {
                        ...fn,
                        segments: newSegments
                    };
                })
            };
        }));
    };

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                <header className="text-center">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">Footnotary</h1>
                    <p className="text-gray-600">Extract and compare footnotes from Word documents</p>
                </header>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
                        <span className="block sm:inline">{error}</span>
                    </div>
                )}

                {columns.length === 0 ? (
                    <div className="max-w-xl mx-auto bg-white p-8 rounded-xl shadow-md">
                        <h2 className="text-xl font-semibold mb-4 text-center">Start by uploading a source document</h2>
                        <FileUpload onUpload={handleSourceUpload} label="Upload Source Document" disabled={isLoading} />
                        {isLoading && <p className="text-center mt-4 text-blue-500">Processing...</p>}
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm">
                            <h2 className="text-lg font-semibold">Comparison View</h2>
                            <div className="w-64">
                                <FileUpload onUpload={handleAddColumn} label="Add Column" disabled={isLoading} />
                            </div>
                        </div>

                        {isLoading && <div className="text-center py-2 text-blue-500">Processing...</div>}

                        <FootnoteTable
                            columns={columns}
                            onUpdateFootnote={handleUpdateFootnote}
                        />

                        <div className="text-center">
                            <button
                                onClick={() => setColumns([])}
                                className="text-sm text-red-500 hover:text-red-700 underline"
                            >
                                Reset All
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default App;
