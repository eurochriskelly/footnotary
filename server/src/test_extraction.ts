import AdmZip from 'adm-zip';
import { FootnoteService } from './footnoteService';
import fs from 'fs';
import path from 'path';

const createSampleDocx = () => {
    const zip = new AdmZip();
    const footnotesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:footnote w:type="separator" w:id="-1">
    <w:p><w:r><w:separator/></w:r></w:p>
  </w:footnote>
  <w:footnote w:type="continuationSeparator" w:id="0">
    <w:p><w:r><w:continuationSeparator/></w:r></w:p>
  </w:footnote>
  <w:footnote w:id="1">
    <w:p>
      <w:r><w:t>This is the first footnote.</w:t></w:r>
    </w:p>
  </w:footnote>
  <w:footnote w:id="2">
    <w:p>
      <w:r><w:t>This is the second footnote with </w:t></w:r>
      <w:r><w:t>multiple runs.</w:t></w:r>
    </w:p>
  </w:footnote>
</w:footnotes>`;

    zip.addFile('word/footnotes.xml', Buffer.from(footnotesXml));
    return zip.toBuffer();
};

const runTest = async () => {
    const service = new FootnoteService();
    const buffer = createSampleDocx();

    console.log('Testing extraction...');
    try {
        const footnotes = await service.extractFootnotes(buffer);
        console.log('Extracted footnotes:', JSON.stringify(footnotes, null, 2));

        if (footnotes.length === 2 &&
            footnotes[0].text === 'This is the first footnote.' &&
            footnotes[1].text === 'This is the second footnote with multiple runs.') {
            console.log('SUCCESS: Footnotes extracted correctly.');
        } else {
            console.error('FAILURE: Footnotes do not match expected output.');
            process.exit(1);
        }
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

runTest();
