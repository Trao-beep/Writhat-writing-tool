// ai-writing-assistant.js
// AI Writing Assistant for Academic Writing

export class AIWritingAssistant {
  constructor(apiKey = null, provider = 'anthropic') {
    this.apiKey = apiKey;
    this.provider = provider; // 'anthropic' or 'openai'
    this.isAnalyzing = false;
  }

  // Main function to analyze academic writing
  async analyzeWriting(text) {
    if (!text || text.trim().length < 50) {
      throw new Error("Text is too short to analyze (minimum 50 characters)");
    }

    if (this.isAnalyzing) {
      throw new Error("Analysis already in progress");
    }

    this.isAnalyzing = true;

    try {
      const prompt = this.buildPrompt(text);
      const response = await this.callAPI(prompt);
      const suggestions = this.parseResponse(response);
      return suggestions;
    } finally {
      this.isAnalyzing = false;
    }
  }

  buildPrompt(text) {
    return `You are an expert academic writing assistant. Analyze the following research paper text and provide specific, actionable suggestions.

Focus on:
1. **Passive Voice**: Identify passive constructions and suggest active alternatives
2. **Clarity**: Flag unclear or overly complex sentences
3. **Academic Tone**: Identify casual language that should be more formal
4. **Conciseness**: Find wordy phrases that can be simplified
5. **Weak Language**: Spot hedging words and suggest stronger alternatives

TEXT TO ANALYZE:
${text}

IMPORTANT: Return your response as a JSON array with this exact structure:
[
  {
    "type": "passive_voice",
    "original": "The experiment was conducted by the researchers",
    "suggestion": "The researchers conducted the experiment",
    "explanation": "Active voice is clearer and more direct"
  },
  {
    "type": "clarity",
    "original": "Due to the fact that the results showed...",
    "suggestion": "Because the results showed...",
    "explanation": "Simpler phrasing improves readability"
  }
]

Types: passive_voice, clarity, tone, conciseness, weak_language

Provide 5-10 specific suggestions. Return ONLY the JSON array, no other text.`;
  }

  async callAPI(prompt) {
    if (this.provider === 'anthropic') {
      return await this.callAnthropic(prompt);
    } else {
      return await this.callOpenAI(prompt);
    }
  }

  async callAnthropic(prompt) {
    // Import Firebase auth and functions
    const { getFunctions, httpsCallable, connectFunctionsEmulator } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js');
    
    const functions = getFunctions();
    
    // Connect to Functions emulator when running locally
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      try {
        connectFunctionsEmulator(functions, 'localhost', 5001);
        console.log('Connected to Functions emulator');
      } catch (error) {
        console.log('Functions emulator already connected or not available');
      }
    }
    
    const analyzeWriting = httpsCallable(functions, 'analyzeWriting');
    
    try {
      const result = await analyzeWriting({ prompt: prompt });
      
      // Check if response has the expected structure
      if (result.data && result.data.content && result.data.content[0]) {
        return result.data.content[0].text;
      } else {
        throw new Error("Invalid response from AI");
      }
    } catch (error) {
      console.error('Cloud Function Error:', error);
      throw new Error(`AI analysis failed: ${error.message}`);
    }
  }

  async callOpenAI(prompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [{
          role: 'system',
          content: 'You are an expert academic writing assistant. Always return valid JSON.'
        }, {
          role: 'user',
          content: prompt
        }],
        temperature: 0.3
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  parseResponse(response) {
    try {
      // Try to extract JSON from response
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("No JSON array found in response");
      }

      let jsonText = jsonMatch[0];
      
      // Clean up common JSON issues
      // Remove trailing commas before closing brackets/braces
      jsonText = jsonText.replace(/,(\s*[}\]])/g, '$1');
      
      // Try to parse
      const suggestions = JSON.parse(jsonText);
      
      // Validate structure
      if (!Array.isArray(suggestions)) {
        throw new Error("Response is not an array");
      }

      return suggestions.filter(s => 
        s.type && s.original && s.suggestion && s.explanation
      );
    } catch (error) {
      console.error("Failed to parse AI response:", error);
      console.error("Response text:", response);
      throw new Error("Failed to parse AI suggestions. Please try again.");
    }
  }

  // Quick check - cheaper, faster analysis for real-time feedback
  async quickCheck(text) {
    if (!text || text.trim().length < 20) {
      return [];
    }

    const prompt = `Quickly analyze this text for the top 3 most critical issues (passive voice, clarity, or tone). Return as JSON array.

TEXT: ${text}

Return format: [{"type": "passive_voice", "original": "...", "suggestion": "...", "explanation": "..."}]`;

    try {
      const response = await this.callAPI(prompt);
      return this.parseResponse(response);
    } catch (error) {
      console.error("Quick check failed:", error);
      return [];
    }
  }

  // Get estimated cost for analysis
  estimateCost(text) {
    const tokens = Math.ceil(text.length / 4); // Rough estimate
    
    if (this.provider === 'anthropic') {
      // Claude pricing: $0.003 per 1K input tokens
      const cost = (tokens / 1000) * 0.003;
      return {
        tokens,
        cost: cost.toFixed(4),
        currency: 'USD'
      };
    } else {
      // GPT-4 pricing: $0.03 per 1K tokens
      const cost = (tokens / 1000) * 0.03;
      return {
        tokens,
        cost: cost.toFixed(4),
        currency: 'USD'
      };
    }
  }
}
