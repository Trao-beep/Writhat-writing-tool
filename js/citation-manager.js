// citation-manager.js
// Smart Citation System for Academic Writing

export class CitationManager {
  constructor() {
    this.citations = new Map(); // Store all citations: key -> citation object
    this.citationStyle = 'APA'; // Default style
    this.searchResults = [];
    this.isSearching = false;
  }

  // Search for papers using CrossRef API (free, no API key needed)
  async searchPapers(query) {
    if (!query || query.trim().length < 3) {
      return [];
    }

    this.isSearching = true;
    
    try {
      // Use CrossRef API to search for academic papers
      const response = await fetch(
        `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=10&select=DOI,title,author,published,container-title,volume,issue,page`
      );
      
      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      
      // Transform results to our format
      this.searchResults = data.message.items.map(item => ({
        doi: item.DOI,
        title: item.title ? item.title[0] : 'Unknown Title',
        authors: this.formatAuthors(item.author || []),
        year: this.extractYear(item.published),
        journal: item['container-title'] ? item['container-title'][0] : '',
        volume: item.volume || '',
        issue: item.issue || '',
        pages: item.page || '',
        raw: item
      }));

      return this.searchResults;
    } catch (error) {
      console.error('Citation search error:', error);
      return [];
    } finally {
      this.isSearching = false;
    }
  }

  // Search by DOI directly
  async searchByDOI(doi) {
    try {
      const response = await fetch(`https://api.crossref.org/works/${doi}`);
      
      if (!response.ok) {
        throw new Error('DOI not found');
      }

      const data = await response.json();
      const item = data.message;
      
      return {
        doi: item.DOI,
        title: item.title ? item.title[0] : 'Unknown Title',
        authors: this.formatAuthors(item.author || []),
        year: this.extractYear(item.published),
        journal: item['container-title'] ? item['container-title'][0] : '',
        volume: item.volume || '',
        issue: item.issue || '',
        pages: item.page || '',
        raw: item
      };
    } catch (error) {
      console.error('DOI lookup error:', error);
      return null;
    }
  }

  // Format authors array
  formatAuthors(authors) {
    if (!authors || authors.length === 0) return [];
    
    return authors.map(author => ({
      given: author.given || '',
      family: author.family || '',
      full: `${author.given || ''} ${author.family || ''}`.trim()
    }));
  }

  // Extract year from published date
  extractYear(published) {
    if (!published) return 'n.d.';
    
    if (published['date-parts'] && published['date-parts'][0]) {
      return published['date-parts'][0][0].toString();
    }
    
    return 'n.d.';
  }

  // Add citation to collection
  addCitation(paper) {
    const key = this.generateCitationKey(paper);
    
    if (!this.citations.has(key)) {
      this.citations.set(key, {
        ...paper,
        key: key,
        addedAt: new Date().toISOString()
      });
    }
    
    return key;
  }

  // Generate unique citation key (e.g., "Smith2023")
  generateCitationKey(paper) {
    const firstAuthor = paper.authors && paper.authors.length > 0 
      ? paper.authors[0].family 
      : 'Unknown';
    
    const year = paper.year || 'nd';
    let key = `${firstAuthor}${year}`;
    
    // Handle duplicates by adding letters (Smith2023, Smith2023a, Smith2023b)
    let suffix = '';
    let counter = 0;
    while (this.citations.has(key + suffix)) {
      counter++;
      suffix = String.fromCharCode(96 + counter); // a, b, c, etc.
    }
    
    return key + suffix;
  }

  // Format inline citation based on style
  formatInlineCitation(key, style = this.citationStyle) {
    const citation = this.citations.get(key);
    if (!citation) return `(${key})`;

    const firstAuthor = citation.authors && citation.authors.length > 0 
      ? citation.authors[0].family 
      : 'Unknown';
    
    const year = citation.year;

    switch (style.toUpperCase()) {
      case 'APA':
      case 'MLA':
      case 'CHICAGO':
        // All these use (Author, Year) format for in-text citations
        if (citation.authors.length === 1) {
          return `(${firstAuthor}, ${year})`;
        } else if (citation.authors.length === 2) {
          return `(${firstAuthor} & ${citation.authors[1].family}, ${year})`;
        } else {
          return `(${firstAuthor} et al., ${year})`;
        }
      
      case 'IEEE':
        // IEEE uses numbered citations [1]
        const index = Array.from(this.citations.keys()).indexOf(key) + 1;
        return `[${index}]`;
      
      default:
        return `(${firstAuthor}, ${year})`;
    }
  }

  // Generate full reference based on style
  formatReference(key, style = this.citationStyle) {
    const citation = this.citations.get(key);
    if (!citation) return '';

    switch (style.toUpperCase()) {
      case 'APA':
        return this.formatAPA(citation);
      case 'MLA':
        return this.formatMLA(citation);
      case 'CHICAGO':
        return this.formatChicago(citation);
      case 'IEEE':
        return this.formatIEEE(citation);
      default:
        return this.formatAPA(citation);
    }
  }

  // APA format: Author, A. A. (Year). Title. Journal, Volume(Issue), pages. DOI
  formatAPA(citation) {
    const authors = citation.authors.map(a => 
      `${a.family}, ${a.given ? a.given.charAt(0) + '.' : ''}`
    ).join(', ');
    
    const year = citation.year;
    const title = citation.title;
    const journal = citation.journal ? `<em>${citation.journal}</em>` : '';
    const volume = citation.volume ? `, <em>${citation.volume}</em>` : '';
    const issue = citation.issue ? `(${citation.issue})` : '';
    const pages = citation.pages ? `, ${citation.pages}` : '';
    const doi = citation.doi ? `. https://doi.org/${citation.doi}` : '';
    
    return `${authors} (${year}). ${title}. ${journal}${volume}${issue}${pages}${doi}`;
  }

  // MLA format: Author. "Title." Journal, Volume, Issue, Year, pages.
  formatMLA(citation) {
    const authors = citation.authors.map((a, i) => 
      i === 0 ? `${a.family}, ${a.given}` : `${a.given} ${a.family}`
    ).join(', ');
    
    const title = `"${citation.title}."`;
    const journal = citation.journal ? `<em>${citation.journal}</em>` : '';
    const volume = citation.volume ? `, vol. ${citation.volume}` : '';
    const issue = citation.issue ? `, no. ${citation.issue}` : '';
    const year = citation.year ? `, ${citation.year}` : '';
    const pages = citation.pages ? `, pp. ${citation.pages}` : '';
    
    return `${authors}. ${title} ${journal}${volume}${issue}${year}${pages}.`;
  }

  // Chicago format: Author. Year. "Title." Journal Volume (Issue): pages.
  formatChicago(citation) {
    const authors = citation.authors.map((a, i) => 
      i === 0 ? `${a.family}, ${a.given}` : `${a.given} ${a.family}`
    ).join(', ');
    
    const year = citation.year;
    const title = `"${citation.title}."`;
    const journal = citation.journal ? `<em>${citation.journal}</em>` : '';
    const volume = citation.volume ? ` ${citation.volume}` : '';
    const issue = citation.issue ? ` (${citation.issue})` : '';
    const pages = citation.pages ? `: ${citation.pages}` : '';
    
    return `${authors}. ${year}. ${title} ${journal}${volume}${issue}${pages}.`;
  }

  // IEEE format: [#] Authors, "Title," Journal, vol. #, no. #, pp. pages, Year.
  formatIEEE(citation) {
    const index = Array.from(this.citations.keys()).indexOf(citation.key) + 1;
    const authors = citation.authors.map(a => `${a.given.charAt(0)}. ${a.family}`).join(', ');
    
    const title = `"${citation.title},"`;
    const journal = citation.journal ? `<em>${citation.journal}</em>` : '';
    const volume = citation.volume ? `, vol. ${citation.volume}` : '';
    const issue = citation.issue ? `, no. ${citation.issue}` : '';
    const pages = citation.pages ? `, pp. ${citation.pages}` : '';
    const year = citation.year ? `, ${citation.year}` : '';
    
    return `[${index}] ${authors}, ${title} ${journal}${volume}${issue}${pages}${year}.`;
  }

  // Generate complete bibliography
  generateBibliography(style = this.citationStyle) {
    const references = Array.from(this.citations.keys())
      .map(key => this.formatReference(key, style))
      .filter(ref => ref);
    
    if (references.length === 0) {
      return '<p><em>No references yet. Start citing with @</em></p>';
    }

    // Sort alphabetically by first author's last name
    references.sort();
    
    return references.map(ref => `<p class="reference-item">${ref}</p>`).join('\n');
  }

  // Change citation style
  setStyle(style) {
    this.citationStyle = style;
  }

  // Get all citations
  getAllCitations() {
    return Array.from(this.citations.values());
  }

  // Remove citation
  removeCitation(key) {
    return this.citations.delete(key);
  }

  // Clear all citations
  clearAll() {
    this.citations.clear();
  }

  // Export citations as BibTeX
  exportBibTeX() {
    let bibtex = '';
    
    this.citations.forEach((citation, key) => {
      const authors = citation.authors.map(a => `${a.family}, ${a.given}`).join(' and ');
      
      bibtex += `@article{${key},\n`;
      bibtex += `  author = {${authors}},\n`;
      bibtex += `  title = {${citation.title}},\n`;
      if (citation.journal) bibtex += `  journal = {${citation.journal}},\n`;
      if (citation.volume) bibtex += `  volume = {${citation.volume}},\n`;
      if (citation.issue) bibtex += `  number = {${citation.issue}},\n`;
      if (citation.pages) bibtex += `  pages = {${citation.pages}},\n`;
      bibtex += `  year = {${citation.year}},\n`;
      if (citation.doi) bibtex += `  doi = {${citation.doi}}\n`;
      bibtex += `}\n\n`;
    });
    
    return bibtex;
  }

  // Save citations to localStorage for persistence
  saveCitations() {
    const data = {
      citations: Array.from(this.citations.entries()),
      style: this.citationStyle
    };
    localStorage.setItem('writhat_citations', JSON.stringify(data));
  }

  // Load citations from localStorage
  loadCitations() {
    try {
      const data = JSON.parse(localStorage.getItem('writhat_citations'));
      if (data) {
        this.citations = new Map(data.citations);
        this.citationStyle = data.style || 'APA';
      }
    } catch (error) {
      console.error('Error loading citations:', error);
    }
  }
}
