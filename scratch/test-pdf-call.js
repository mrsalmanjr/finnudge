
const { PDFParse } = require('pdf-parse');
try {
  PDFParse(Buffer.from('%PDF-1.4')).then(d => console.log('Success')).catch(e => console.log('Error as expected:', e.message));
} catch (e) {
  console.log('Immediate error:', e.message);
}
