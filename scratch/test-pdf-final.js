
const { PDFParse } = require('pdf-parse');
async function test() {
  try {
    const p = new PDFParse(new Uint8Array(Buffer.from('%PDF-1.4')));
    const text = await p.getText();
    console.log('Text type:', typeof text);
    console.log('Text content:', text);
  } catch (e) {
    console.log('Error:', e.message);
  }
}
test();
