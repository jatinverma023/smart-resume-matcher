const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

async function parseResume(buffer, mimeType) {
    if (mimeType === 'application/pdf') {
        if (buffer.toString('ascii', 0, 5) !== '%PDF-') {
            throw new Error('Invalid PDF header');
        }
        const parser = new PDFParse({ data: Uint8Array.from(buffer) });
        try {
            const result = await parser.getText();
            return result.text.trim();
        } finally {
            await parser.destroy();
        }
    }

    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        && buffer.length >= 4 && buffer.readUInt32LE(0) === 0x04034b50) {
        const result = await mammoth.extractRawText({ buffer });
        return result.value.trim();
    }
    throw new Error('Invalid document format');
}

module.exports = { parseResume };
