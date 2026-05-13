// export-manager.js - COMPLETE AND FIXED VERSION

export const ExportManager = {
  
  // Convert HTML content to LaTeX with proper formatting
  htmlToLaTeX(htmlContent) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    
    let latex = '';
    
    const processNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        // Escape special LaTeX characters
        let text = node.textContent;
        text = text.replace(/\\/g, '\\textbackslash{}');
        text = text.replace(/[&%$#_{}]/g, '\\$&');
        text = text.replace(/~/g, '\\textasciitilde{}');
        text = text.replace(/\^/g, '\\textasciicircum{}');
        return text;
      }
      
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      
      const tag = node.tagName.toLowerCase();
      const classList = Array.from(node.classList || []);
      
      // Handle equations (preserve LaTeX)
      if (classList.includes('equation-inline')) {
        const latexCode = node.getAttribute('data-latex') || node.textContent.replace(/\\\(|\\\)/g, '').trim();
        return `$${latexCode}$`;
      }
      
      if (classList.includes('equation-display')) {
        const latexCode = node.getAttribute('data-latex') || node.textContent.replace(/\\\[|\\\]/g, '').trim();
        return `\n\\[\n${latexCode}\n\\]\n`;
      }
      
      // Handle text formatting
      if (classList.includes('bold-text') || tag === 'b' || tag === 'strong') {
        return `\\textbf{${processChildren(node)}}`;
      }
      
      if (classList.includes('italic-text') || tag === 'i' || tag === 'em') {
        return `\\textit{${processChildren(node)}}`;
      }
      
      if (classList.includes('underline-text') || tag === 'u') {
        return `\\underline{${processChildren(node)}}`;
      }
      
      if (classList.includes('highlight-text')) {
        return `\\colorbox{yellow}{${processChildren(node)}}`;
      }
      
      // Handle headings
      if (classList.includes('heading-1') || tag === 'h1') {
        return `\n\\section{${processChildren(node)}}\n`;
      }
      
      if (classList.includes('heading-2') || tag === 'h2') {
        return `\n\\subsection{${processChildren(node)}}\n`;
      }
      
      if (classList.includes('heading-3') || tag === 'h3') {
        return `\n\\subsubsection{${processChildren(node)}}\n`;
      }
      
      // Handle quotes
      if (classList.includes('quote-text') || tag === 'blockquote') {
        return `\n\\begin{quote}\n${processChildren(node)}\n\\end{quote}\n`;
      }
      
      // Handle citations
      if (classList.includes('citation-text')) {
        return `\\cite{${processChildren(node)}}`;
      }
      
      // Handle lists
      if (tag === 'ul') {
        return `\n\\begin{itemize}\n${processChildren(node)}\\end{itemize}\n`;
      }
      
      if (tag === 'ol') {
        return `\n\\begin{enumerate}\n${processChildren(node)}\\end{enumerate}\n`;
      }
      
      if (tag === 'li') {
        return `\\item ${processChildren(node)}\n`;
      }
      
      // Handle line breaks and paragraphs
      if (tag === 'br') {
        return '\n\n';
      }
      
      if (tag === 'p' || tag === 'div') {
        const content = processChildren(node);
        return content ? `${content}\n\n` : '';
      }
      
      // Handle tables
      if (tag === 'table') {
        return this.convertTableToLaTeX(node);
      }
      
      // Default: process children
      return processChildren(node);
    };
    
    const processChildren = (node) => {
      return Array.from(node.childNodes)
        .map(child => processNode(child))
        .join('');
    };
    
    latex = processChildren(tempDiv);
    
    // Clean up excessive newlines
    latex = latex.replace(/\n{3,}/g, '\n\n');
    
    return latex.trim();
  },
  
  convertTableToLaTeX(tableNode) {
    const rows = Array.from(tableNode.querySelectorAll('tr'));
    if (rows.length === 0) return '';
    
    const firstRow = rows[0];
    const colCount = firstRow.querySelectorAll('th, td').length;
    const colSpec = 'l'.repeat(colCount);
    
    let latex = `\n\\begin{table}[h]\n\\centering\n\\begin{tabular}{${colSpec}}\n\\hline\n`;
    
    rows.forEach((row, idx) => {
      const cells = Array.from(row.querySelectorAll('th, td'));
      const cellContents = cells.map(cell => cell.textContent.trim()).join(' & ');
      latex += cellContents + ' \\\\\n';
      
      if (idx === 0) {
        latex += '\\hline\n';
      }
    });
    
    latex += '\\hline\n\\end{tabular}\n\\caption{Table caption}\n\\end{table}\n';
    
    return latex;
  },

  exportToLaTeX(title, content) {
    const latexBody = this.htmlToLaTeX(content);

    const fullLatex = `\\documentclass[12pt]{article}
\\usepackage{amsmath}
\\usepackage{amssymb}
\\usepackage{graphicx}
\\usepackage{hyperref}
\\usepackage{xcolor}
\\usepackage{colortbl}
\\usepackage[margin=1in]{geometry}

\\title{${title.replace(/[&%$#_{}]/g, '\\$&')}}
\\author{}
\\date{\\today}

\\begin{document}

\\maketitle

${latexBody}

\\end{document}`;

    this.downloadFile(fullLatex, `${title}.tex`, 'text/plain');
  },

  exportToHTML(title, content) {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(title)}</title>
  <script src="https://polyfill.io/v3/polyfill.min.js?features=es6"></script>
  <script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
  <style>
    body { 
      font-family: 'Times New Roman', serif; 
      max-width: 800px; 
      margin: 40px auto; 
      line-height: 1.8; 
      padding: 20px; 
      background: white;
    }
    h1 { 
      text-align: center; 
      border-bottom: 2px solid #333; 
      padding-bottom: 10px; 
      margin-bottom: 30px;
    }
    .equation-display { 
      text-align: center; 
      margin: 20px 0; 
      padding: 20px; 
      background: #f8f9fa; 
      border-radius: 8px;
    }
    .equation-inline { 
      background: #e3f2fd; 
      padding: 2px 8px; 
      border-radius: 4px; 
      margin: 0 3px;
    }
    .bold-text { font-weight: bold; }
    .italic-text { font-style: italic; }
    .underline-text { text-decoration: underline; }
    .highlight-text { background: #fff3cd; padding: 2px 6px; }
    .quote-text {
      border-left: 4px solid #3498db;
      padding: 20px;
      margin: 20px 0;
      background: #f8f9fa;
      font-style: italic;
    }
    table {
      border-collapse: collapse;
      width: 100%;
      margin: 20px 0;
    }
    th, td {
      border: 1px solid #ddd;
      padding: 12px;
      text-align: left;
    }
    th {
      background: #f2f2f2;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <h1>${this.escapeHtml(title)}</h1>
  ${content}
</body>
</html>`;
    
    this.downloadFile(html, `${title}.html`, 'text/html');
  },

  exportToMarkdown(title, content) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = content;
    
    let markdown = `# ${title}\n\n`;
    
    const processNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent;
      }
      
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      
      const tag = node.tagName.toLowerCase();
      const classList = Array.from(node.classList || []);
      
      if (classList.includes('equation-inline')) {
        const latex = node.getAttribute('data-latex') || node.textContent.replace(/\\\(|\\\)/g, '').trim();
        return `$${latex}$`;
      }
      
      if (classList.includes('equation-display')) {
        const latex = node.getAttribute('data-latex') || node.textContent.replace(/\\\[|\\\]/g, '').trim();
        return `\n$$${latex}$$\n`;
      }
      
      if (classList.includes('bold-text') || tag === 'b' || tag === 'strong') {
        return `**${processChildren(node)}**`;
      }
      
      if (classList.includes('italic-text') || tag === 'i' || tag === 'em') {
        return `*${processChildren(node)}*`;
      }
      
      if (classList.includes('heading-1') || tag === 'h1') {
        return `\n# ${processChildren(node)}\n\n`;
      }
      
      if (classList.includes('heading-2') || tag === 'h2') {
        return `\n## ${processChildren(node)}\n\n`;
      }
      
      if (classList.includes('heading-3') || tag === 'h3') {
        return `\n### ${processChildren(node)}\n\n`;
      }
      
      if (classList.includes('quote-text') || tag === 'blockquote') {
        return `\n> ${processChildren(node)}\n\n`;
      }
      
      if (tag === 'ul') {
        return `\n${processChildren(node)}`;
      }
      
      if (tag === 'ol') {
        return `\n${processChildren(node)}`;
      }
      
      if (tag === 'li') {
        return `- ${processChildren(node)}\n`;
      }
      
      if (tag === 'br') {
        return '\n';
      }
      
      if (tag === 'p' || tag === 'div') {
        return `${processChildren(node)}\n\n`;
      }
      
      return processChildren(node);
    };
    
    const processChildren = (node) => {
      return Array.from(node.childNodes)
        .map(child => processNode(child))
        .join('');
    };
    
    markdown += processChildren(tempDiv);
    markdown = markdown.replace(/\n{3,}/g, '\n\n').trim();
    
    this.downloadFile(markdown, `${title}.md`, 'text/plain');
  },

  exportToPlainText(title, content) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = content;
    const plainText = tempDiv.textContent || tempDiv.innerText || '';
    
    const text = `${title}\n${"=".repeat(title.length)}\n\n${plainText}`;
    this.downloadFile(text, `${title}.txt`, 'text/plain');
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};