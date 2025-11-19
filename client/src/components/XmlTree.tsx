import React, { useState } from 'react';

interface XmlTreeProps {
    data: any;
    label?: string;
    defaultExpanded?: boolean;
}

export const XmlTree: React.FC<XmlTreeProps> = ({ data, label, defaultExpanded = false }) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded);

    if (data === null || data === undefined) {
        return (
            <div className="font-mono text-sm">
                {label && <span className="text-purple-600 mr-2">{label}:</span>}
                <span className="text-gray-400">null</span>
            </div>
        );
    }

    if (typeof data === 'string' || typeof data === 'number' || typeof data === 'boolean') {
        return (
            <div className="font-mono text-sm">
                {label && <span className="text-purple-600 mr-2">{label}:</span>}
                <span className="text-blue-600 break-all">{String(data)}</span>
            </div>
        );
    }

    const isArray = Array.isArray(data);
    const isEmpty = isArray ? data.length === 0 : Object.keys(data).length === 0;

    if (isEmpty) {
        return (
            <div className="font-mono text-sm">
                {label && <span className="text-purple-600 mr-2">{label}:</span>}
                <span className="text-gray-500">{isArray ? '[]' : '{}'}</span>
            </div>
        );
    }

    return (
        <div className="font-mono text-sm">
            <div
                className="flex items-center cursor-pointer hover:bg-gray-50 rounded px-1 -ml-1"
                onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(!isExpanded);
                }}
            >
                <span className="text-gray-400 mr-1 w-4 inline-block text-center">
                    {isExpanded ? '▼' : '▶'}
                </span>
                {label && <span className="text-purple-600 mr-2">{label}:</span>}
                <span className="text-gray-500 text-xs">
                    {isArray ? `Array(${data.length})` : 'Object'}
                </span>
            </div>

            {isExpanded && (
                <div className="ml-4 border-l border-gray-200 pl-2">
                    {isArray ? (
                        data.map((item: any, index: number) => (
                            <XmlTree key={index} data={item} label={String(index)} />
                        ))
                    ) : (
                        Object.entries(data).map(([key, value]) => (
                            <XmlTree key={key} data={value} label={key} />
                        ))
                    )}
                </div>
            )}
        </div>
    );
};
