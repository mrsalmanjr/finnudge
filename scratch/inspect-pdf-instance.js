
const { PDFParse } = require('pdf-parse');
const p = new PDFParse(Buffer.from('%PDF-1.4'));
console.log('Keys of PDFParse instance:', Object.getOwnPropertyNames(Object.getPrototypeOf(p)));
