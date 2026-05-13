// pdf-summarizer.js
// Quick PDF Summarizer for Research Writing

export class PDFSummarizer {
  constructor() {
    this.currentSummaries = new Map(); // Store summaries: filename -> summary data
    this.isProcessing = false;
  }

  // Parse PDF and extract text using PDF.js
  async extractTextFromPDF(file) {
    return new Promise(async (resolve, reject) => {
      try {
        const arrayBuffer = await file.arrayBuffer();
        
        // Load PDF.js
        if (!window.pdfjsLib) {
          throw new Error('PDF.js library not loaded');
        }

        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';
        
        // Extract text from each page
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map(item => item.str).join(' ');
          fullText += pageText + '\n\n';
        }
        
        resolve(fullText.trim());
      } catch (error) {
        console.error('PDF extraction error:', error);
        reject(error);
      }
    });
  }

  // Summarize text using Claude API
  async summarizePaper(text, filename) {
    if (this.isProcessing) {
      throw new Error('Already processing a PDF. Please wait.');
    }

    this.isProcessing = true;

    try {
      // Truncate if too long (Claude Haiku has limits)
      const maxLength = 15000; // ~3750 tokens
      const truncatedText = text.length > maxLength 
        ? text.substring(0, maxLength) + '...[truncated]'
        : text;

      const prompt = this.buildSummarizationPrompt(truncatedText);
      
      // Call Cloud Function
      const { getFunctions, httpsCallable, connectFunctionsEmulator } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js');

      const functions = getFunctions();

      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        try {
          connectFunctionsEmulator(functions, 'localhost', 5001);
        } catch (e) {}
      }

      const summarizePDF = httpsCallable(functions, 'analyzeWriting');
      
      const result = await summarizePDF({ prompt: prompt });
      
      if (result.data && result.data.content && result.data.content[0]) {
        const summaryText = result.data.content[0].text;
        const parsedSummary = this.parseSummaryResponse(summaryText);
        
        // Store summary
        this.currentSummaries.set(filename, {
          filename,
          summary: parsedSummary,
          timestamp: new Date().toISOString(),
          originalText: truncatedText
        });
        
        return parsedSummary;
      } else {
        throw new Error("Invalid response from AI");
      }
      
    } catch (error) {
      console.error('Summarization error:', error);
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  // Build prompt for summarization
  buildSummarizationPrompt(text) {
    return `You are a research assistant. Analyze this academic paper and provide a concise, structured summary.

PAPER TEXT:
${text}

Please provide a summary in this EXACT format:

**Title:** [Extract or infer the paper title]

**Authors & Year:** [Extract if available, otherwise say "Not found"]

**Key Findings:**
• [Main finding 1]
• [Main finding 2]
• [Main finding 3]

**Methods:**
[Brief description of methodology - 1-2 sentences]

**Results:**
[Key results and data - 2-3 sentences]

**Conclusions:**
[Main conclusions and implications - 2-3 sentences]

**Relevance:**
[Why this paper matters / potential applications - 1-2 sentences]

Keep each section concise and scientist-level. Focus on facts, not fluff.`;
  }

  // Parse AI response into structured format
  parseSummaryResponse(text) {
    // Extract sections using regex
    const titleMatch = text.match(/\*\*Title:\*\*\s*(.+)/i);
    const authorsMatch = text.match(/\*\*Authors?\s*&?\s*Year:\*\*\s*(.+)/i);
    const findingsMatch = text.match(/\*\*Key Findings:\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
    const methodsMatch = text.match(/\*\*Methods?:\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
    const resultsMatch = text.match(/\*\*Results?:\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
    const conclusionsMatch = text.match(/\*\*Conclusions?:\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
    const relevanceMatch = text.match(/\*\*Relevance:\*\*\s*([\s\S]*?)(?=\*\*|$)/i);

    return {
      title: titleMatch ? titleMatch[1].trim() : 'Unknown',
      authors: authorsMatch ? authorsMatch[1].trim() : 'Not found',
      findings: findingsMatch ? findingsMatch[1].trim() : 'Not extracted',
      methods: methodsMatch ? methodsMatch[1].trim() : 'Not extracted',
      results: resultsMatch ? resultsMatch[1].trim() : 'Not extracted',
      conclusions: conclusionsMatch ? conclusionsMatch[1].trim() : 'Not extracted',
      relevance: relevanceMatch ? relevanceMatch[1].trim() : 'Not extracted',
      fullText: text
    };
  }

  // Get all summaries
  getAllSummaries() {
    return Array.from(this.currentSummaries.values());
  }

  // Get specific summary
  getSummary(filename) {
    return this.currentSummaries.get(filename);
  }

  // Remove summary
  removeSummary(filename) {
    return this.currentSummaries.delete(filename);
  }

  // Clear all summaries
  clearAll() {
    this.currentSummaries.clear();
  }

  // Save summaries to localStorage
  saveSummaries() {
    const data = {
      summaries: Array.from(this.currentSummaries.entries())
    };
    localStorage.setItem('writhat_summaries', JSON.stringify(data));
  }

  // Load summaries from localStorage
  loadSummaries() {
    try {
      const data = JSON.parse(localStorage.getItem('writhat_summaries'));
      if (data && data.summaries) {
        this.currentSummaries = new Map(data.summaries);
      }
    } catch (error) {
      console.error('Error loading summaries:', error);
    }
  }

  // Export summary as text
  exportSummaryAsText(filename) {
    const summary = this.currentSummaries.get(filename);
    if (!summary) return null;

    const s = summary.summary;
    return `
RESEARCH PAPER SUMMARY
Generated by Writhat
=====================

Title: ${s.title}
Authors: ${s.authors}

KEY FINDINGS
${s.findings}

METHODS
${s.methods}

RESULTS
${s.results}

CONCLUSIONS
${s.conclusions}

RELEVANCE
${s.relevance}

---
Summarized on: ${new Date(summary.timestamp).toLocaleString()}
`.trim();
  }

  // Format summary for display
  formatSummaryHTML(summary) {
    const s = summary.summary;
    
    return `
      <div class="summary-section">
        <h4>📄 ${s.title}</h4>
        <p class="summary-meta">${s.authors}</p>
      </div>
      
      <div class="summary-section">
        <h5>🔍 Key Findings</h5>
        <div class="summary-content">${this.formatBulletPoints(s.findings)}</div>
      </div>
      
      <div class="summary-section">
        <h5>🔬 Methods</h5>
        <div class="summary-content">${s.methods}</div>
      </div>
      
      <div class="summary-section">
        <h5>📊 Results</h5>
        <div class="summary-content">${s.results}</div>
      </div>
      
      <div class="summary-section">
        <h5>💡 Conclusions</h5>
        <div class="summary-content">${s.conclusions}</div>
      </div>
      
      <div class="summary-section">
        <h5>⭐ Relevance</h5>
        <div class="summary-content">${s.relevance}</div>
      </div>
    `;
  }

  // Format bullet points for display
  formatBulletPoints(text) {
    // Convert bullet points to HTML list
    if (text.includes('•') || text.includes('-')) {
      const lines = text.split('\n').filter(l => l.trim());
      const formatted = lines.map(line => {
        const cleaned = line.replace(/^[•\-\*]\s*/, '').trim();
        return cleaned ? `<li>${cleaned}</li>` : '';
      }).filter(l => l).join('');
      
      return formatted ? `<ul>${formatted}</ul>` : text;
    }
    return `<p>${text}</p>`;
  }

  // Extract citation info from summary (for integration with citation system)
  extractCitationInfo(summary) {
    const s = summary.summary;
    
    // Parse authors
    const authorText = s.authors;
    let authors = [];
    
    if (authorText && authorText !== 'Not found') {
      // Try to extract author names
      const authorMatch = authorText.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/g);
      if (authorMatch) {
        authors = authorMatch.slice(0, 3).map(name => {
          const parts = name.split(' ');
          return {
            given: parts.slice(0, -1).join(' '),
            family: parts[parts.length - 1],
            full: name
          };
        });
      }
    }
    
    // Extract year
    const yearMatch = s.authors.match(/\b(19|20)\d{2}\b/);
    const year = yearMatch ? yearMatch[0] : 'n.d.';
    
    return {
      title: s.title,
      authors: authors.length > 0 ? authors : [{ given: '', family: 'Unknown', full: 'Unknown' }],
      year: year,
      journal: '',
      volume: '',
      issue: '',
      pages: '',
      doi: ''
    };
  }
}
