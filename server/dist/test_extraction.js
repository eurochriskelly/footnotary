"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const adm_zip_1 = __importDefault(require("adm-zip"));
const footnoteService_1 = require("./footnoteService");
const createSampleDocx = () => {
    const zip = new adm_zip_1.default();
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
const runTest = () => __awaiter(void 0, void 0, void 0, function* () {
    const service = new footnoteService_1.FootnoteService();
    const buffer = createSampleDocx();
    console.log('Testing extraction...');
    try {
        const footnotes = yield service.extractFootnotes(buffer);
        console.log('Extracted footnotes:', JSON.stringify(footnotes, null, 2));
        if (footnotes.length === 2 &&
            footnotes[0].text === 'This is the first footnote.' &&
            footnotes[1].text === 'This is the second footnote with multiple runs.') {
            console.log('SUCCESS: Footnotes extracted correctly.');
        }
        else {
            console.error('FAILURE: Footnotes do not match expected output.');
            process.exit(1);
        }
    }
    catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
});
runTest();
