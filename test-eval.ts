import { AIService } from './lib/ai-service';
import { z } from 'zod';

console.log('Testing AIService evaluation...');
try {
  console.log('AIService keys:', Object.keys(AIService));
  console.log('Evaluation successful!');
} catch (e) {
  console.error('Evaluation failed:', e);
  process.exit(1);
}
