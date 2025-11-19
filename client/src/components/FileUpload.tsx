import React, { useRef } from 'react';

interface FileUploadProps {
    onUpload: (file: File) => void;
    label: string;
    disabled?: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onUpload, label, disabled }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onUpload(file);
        }
        // Reset input so same file can be selected again if needed
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <div className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 transition-colors cursor-pointer"
            onClick={() => !disabled && fileInputRef.current?.click()}>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".docx"
                className="hidden"
                disabled={disabled}
            />
            <span className="text-gray-600 font-medium">{label}</span>
            <span className="text-xs text-gray-400">Click to upload .docx</span>
        </div>
    );
};
