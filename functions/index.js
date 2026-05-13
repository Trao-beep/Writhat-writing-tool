const {onCall, HttpsError} = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

// Initialize Firebase Admin
admin.initializeApp();

exports.analyzeWriting = onCall(async (request) => {
  try {
    // Access prompt directly from data
    const prompt = request.data.prompt;
    
    if (!prompt || typeof prompt !== 'string') {
      throw new HttpsError('invalid-argument', 'Prompt must be a non-empty string');
    }
    
    console.log('Prompt received, length:', prompt.length);
    
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
    
    if (!ANTHROPIC_API_KEY) {
      throw new HttpsError('failed-precondition', 'ANTHROPIC_API_KEY not configured');
    }
    
    // Trim the API key to remove any whitespace or newlines
    const trimmedApiKey = ANTHROPIC_API_KEY.trim();
    
    console.log('Calling Claude API...');
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': trimmedApiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      console.error('Claude API error:', result);
      throw new HttpsError('internal', `Claude API error: ${result.error?.message || 'Unknown error'}`);
    }
    
    console.log('SUCCESS - returning result');
    return result;
    
  } catch (error) {
    console.error('Function error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
});
