
const { PDFParse } = require('pdf-parse');
async function test() {
  try {
    const p = new PDFParse(Buffer.from('%PDF-1.4'));
    // await p.load(); // try if it's needed
    const text = await p.getText();
    console.log('Text:', text);
  } catch (e) {
    console.log('Error:', e.message);
  }
}
test();
