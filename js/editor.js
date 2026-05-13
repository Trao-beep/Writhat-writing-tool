// Professional Research Editor with Enhanced Formatting

import { DocumentManager } from './firebase-init.js';
import { ExportManager } from './export-manager.js';
import { AIWritingAssistant } from './ai-writing-assistant.js';
import { CitationManager } from './citation-manager.js';
import { PDFSummarizer } from './pdf-summarizer.js';

console.log("Professional research editor loaded!");

// ===== GLOBAL VARIABLES =====
let currentEquationType = 'display';
let savedSelection = null;
let autoSaveTimeout;
let lastSavedContent = '';
let citationManager = null;
let citationSearchType = 'query';
let searchTimeout = null;
let pdfSummarizer = null;
let currentSummary = null;

// ===== UTILITY FUNCTIONS =====
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 15px 25px;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        animation: slideIn 0.3s, fadeOut 0.5s 2.5s;
        ${type === 'success' ? 'background: #27ae60;' : 'background: #e74c3c;'}
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function updateStats() {
    const editor = document.getElementById("documentContent");
    const textContent = editor.textContent || "";
    const words = textContent.trim() ? textContent.split(/\s+/).length : 0;
    const chars = textContent.length;
    const readingTime = Math.ceil(words / 200);
    
    document.getElementById('wordCount').textContent = words.toLocaleString();
    document.getElementById('charCount').textContent = chars.toLocaleString();
    document.getElementById('readingTime').textContent = readingTime;
}

// ===== EQUATION FUNCTIONS =====
function insertEquationBox(type = 'display') {
    console.log("Opening equation box, type:", type);
    currentEquationType = type;
    
    const editor = document.getElementById("documentContent");
    const selection = window.getSelection();
    
    // If no selection or selection not in editor, place cursor at end
    if (selection.rangeCount === 0 || !editor.contains(selection.anchorNode)) {
        const range = document.createRange();
        if (editor.lastChild) {
            range.setStartAfter(editor.lastChild);
        } else {
            range.setStart(editor, 0);
        }
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
    }
    
    // Now save the selection
    savedSelection = selection.getRangeAt(0).cloneRange();
    console.log("Saved cursor position");
    
    const equationBox = document.getElementById("equationBox");
    const typeLabel = document.getElementById("equationTypeLabel");
    
    if (!equationBox) {
        console.error("Equation box not found!");
        return;
    }
    
    equationBox.style.display = "block";
    typeLabel.textContent = type === 'inline' ? '(Inline Equation)' : '(Display Equation)';
    
    document.getElementById("equationInput").value = "";
    document.getElementById("equationPreview").innerHTML = 
        type === 'inline' ? "\\( \\text{Inline equation} \\)" : "\\[ \\text{Display equation} \\]";
    document.getElementById("equationInput").focus();
}

function closeEquationBox() {
    document.getElementById("equationBox").style.display = "none";
}

function addToEquation(symbol) {
    const input = document.getElementById("equationInput");
    const symbols = {
        'frac': '\\frac{}{}', 'sqrt': '\\sqrt{}', '^': '^{}', '_': '_{}',
        'pm': '\\pm', 'mp': '\\mp', 'times': '\\times', 'div': '\\div',
        'cdot': '\\cdot', 'ast': '\\ast', 'star': '\\star',
        'alpha': '\\alpha', 'beta': '\\beta', 'gamma': '\\gamma', 'delta': '\\delta',
        'epsilon': '\\epsilon', 'zeta': '\\zeta', 'eta': '\\eta', 'theta': '\\theta',
        'iota': '\\iota', 'kappa': '\\kappa', 'lambda': '\\lambda', 'mu': '\\mu',
        'nu': '\\nu', 'xi': '\\xi', 'pi': '\\pi', 'rho': '\\rho',
        'sigma': '\\sigma', 'tau': '\\tau', 'upsilon': '\\upsilon', 'phi': '\\phi',
        'chi': '\\chi', 'psi': '\\psi', 'omega': '\\omega',
        'Gamma': '\\Gamma', 'Delta': '\\Delta', 'Theta': '\\Theta', 'Lambda': '\\Lambda',
        'Xi': '\\Xi', 'Pi': '\\Pi', 'Sigma': '\\Sigma', 'Upsilon': '\\Upsilon',
        'Phi': '\\Phi', 'Psi': '\\Psi', 'Omega': '\\Omega',
        'int': '\\int', 'oint': '\\oint', 'sum': '\\sum', 'prod': '\\prod',
        'lim': '\\lim', 'partial': '\\partial', 'nabla': '\\nabla',
        'leq': '\\leq', 'geq': '\\geq', 'neq': '\\neq', 'approx': '\\approx',
        'equiv': '\\equiv', 'propto': '\\propto', 'sim': '\\sim', 'simeq': '\\simeq',
        'cong': '\\cong', 'subset': '\\subset', 'supset': '\\supset', 'in': '\\in',
        'notin': '\\notin', 'forall': '\\forall', 'exists': '\\exists',
        'rightarrow': '\\rightarrow', 'leftarrow': '\\leftarrow', 'leftrightarrow': '\\leftrightarrow',
        'Rightarrow': '\\Rightarrow', 'Leftarrow': '\\Leftarrow', 'Leftrightarrow': '\\Leftrightarrow',
        'uparrow': '\\uparrow', 'downarrow': '\\downarrow', 'updownarrow': '\\updownarrow',
        'infty': '\\infty', 'emptyset': '\\emptyset', 'cup': '\\cup', 'cap': '\\cap',
        'subseteq': '\\subseteq', 'supseteq': '\\supseteq',
        'wedge': '\\wedge', 'vee': '\\vee', 'neg': '\\neg',
        'langle': '\\langle', 'rangle': '\\rangle', 'lceil': '\\lceil', 'rceil': '\\rceil',
        'lfloor': '\\lfloor', 'rfloor': '\\rfloor', 'lbrace': '\\lbrace', 'rbrace': '\\rbrace',
        'hat': '\\hat{}', 'bar': '\\bar{}', 'vec': '\\vec{}', 'dot': '\\dot{}', 'ddot': '\\ddot{}',
        'sin': '\\sin', 'cos': '\\cos', 'tan': '\\tan', 'log': '\\log', 'ln': '\\ln',
        'exp': '\\exp', 'det': '\\det', 'dim': '\\dim', 'hom': '\\hom', 'ker': '\\ker'
    };
    
    if (symbols[symbol]) {
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const selectedText = input.value.substring(start, end);
        
        let symbolCode = symbols[symbol];
        
        if (selectedText) {
            if (symbol === 'frac') symbolCode = `\\frac{${selectedText}}{}`;
            else if (symbol === 'sqrt') symbolCode = `\\sqrt{${selectedText}}`;
            else if (symbol === '^') symbolCode = `^{${selectedText}}`;
            else if (symbol === '_') symbolCode = `_{${selectedText}}`;
            else if (symbol === 'hat') symbolCode = `\\hat{${selectedText}}`;
            else if (symbol === 'bar') symbolCode = `\\bar{${selectedText}}`;
        }
        
        input.value = input.value.substring(0, start) + symbolCode + input.value.substring(end);
        
        setTimeout(() => {
            if (symbol === 'frac') {
                input.selectionStart = start + symbolCode.indexOf('}') + 1;
                input.selectionEnd = start + symbolCode.indexOf('}') + 1;
            } else if (symbolCode.includes('{}}')) {
                input.selectionStart = start + symbolCode.indexOf('{') + 1;
                input.selectionEnd = start + symbolCode.indexOf('{') + 1;
            }
            input.focus();
        }, 10);
        
        updateEquationPreview();
    }
}

function updateEquationPreview() {
    const latexCode = document.getElementById("equationInput").value;
    const preview = document.getElementById("equationPreview");
    
    if (latexCode.trim()) {
        const wrapper = currentEquationType === 'inline' ? '\\( \\)' : '\\[ \\]';
        preview.innerHTML = `${wrapper.substring(0, 2)} ${latexCode} ${wrapper.substring(2)}`;
        if (window.MathJax) {
            MathJax.typesetPromise([preview]).catch(error => {
                console.error('MathJax error:', error);
                preview.innerHTML = '<span style="color: red;">Invalid LaTeX syntax</span>';
            });
        }
    } else {
        preview.innerHTML = currentEquationType === 'inline' ? 
            "\\( \\text{Inline equation} \\)" : "\\[ \\text{Display equation} \\]";
    }
}

function insertEquation() {
    const latexCode = document.getElementById("equationInput").value.trim();
    
    if (!latexCode) {
        showToast("Please enter an equation first!", "error");
        return;
    }
    
    const editor = document.getElementById("documentContent");
    
    if (currentEquationType === 'inline') {
        const equationSpan = document.createElement('span');
        equationSpan.className = 'equation-inline';
        equationSpan.contentEditable = 'false';
        equationSpan.innerHTML = `\\( ${latexCode} \\)`;
        equationSpan.setAttribute('data-latex', latexCode);
        
        if (savedSelection) {
            try {
                savedSelection.deleteContents();
                savedSelection.insertNode(equationSpan);
                
                const space = document.createTextNode(' ');
                savedSelection.setStartAfter(equationSpan);
                savedSelection.insertNode(space);
                savedSelection.setStartAfter(space);
                savedSelection.collapse(true);
                
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(savedSelection);
                
                console.log("Inline equation inserted at saved position");
            } catch (error) {
                console.error("Error inserting at saved position:", error);
                editor.appendChild(equationSpan);
                editor.appendChild(document.createTextNode(' '));
            }
        } else {
            editor.appendChild(equationSpan);
            editor.appendChild(document.createTextNode(' '));
            console.log("No saved position, appended to end");
        }
    } else {
        // Display equation
        const equationDiv = document.createElement('div');
        equationDiv.className = 'equation-display';
        equationDiv.contentEditable = 'false';
        equationDiv.innerHTML = `\\[ ${latexCode} \\]`;
        equationDiv.setAttribute('data-latex', latexCode);
        
        if (savedSelection) {
            try {
                savedSelection.deleteContents();
                savedSelection.insertNode(equationDiv);
                
                const br = document.createElement('br');
                savedSelection.setStartAfter(equationDiv);
                savedSelection.insertNode(br);
                savedSelection.setStartAfter(br);
                savedSelection.collapse(true);
                
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(savedSelection);
                
                console.log("Display equation inserted at saved position");
            } catch (error) {
                console.error("Error inserting at saved position:", error);
                editor.appendChild(equationDiv);
                editor.appendChild(document.createElement('br'));
            }
        } else {
            editor.appendChild(equationDiv);
            editor.appendChild(document.createElement('br'));
            console.log("No saved position, appended to end");
        }
    }
    
    if (window.MathJax) {
        MathJax.typesetPromise([editor]).then(() => {
            console.log("MathJax rendering complete");
            updateStats();
        });
    } else {
        console.log("MathJax not loaded!");
        updateStats();
    }
    
    closeEquationBox();
    showToast("Equation inserted!", "success");
}

// ===== FONT FUNCTIONS =====
function changeFontSize(size) {
    const editor = document.getElementById("documentContent");
    editor.style.fontSize = size;
    
    const button = event.target;
    button.style.backgroundColor = '#3498db';
    button.style.color = 'white';
    
    setTimeout(() => {
        button.style.backgroundColor = '';
        button.style.color = '';
    }, 300);
}

function changeFont(fontFamily) {
    const editor = document.getElementById("documentContent");
    editor.style.fontFamily = fontFamily;
}

// ===== TEXT FORMATTING FUNCTIONS =====
function formatText(type) {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    
    if (type === 'quote') {
        if (selectedText) {
            const range = selection.getRangeAt(0);
            const quoteDiv = document.createElement('div');
            quoteDiv.className = 'quote-text';
            quoteDiv.textContent = selectedText;
            
            range.deleteContents();
            range.insertNode(quoteDiv);
        } else {
            const editor = document.getElementById("documentContent");
            const quoteDiv = document.createElement('div');
            quoteDiv.className = 'quote-text';
            quoteDiv.textContent = 'Quote text here';
            editor.appendChild(quoteDiv);
        }
    } else if (type === 'citation') {
        if (selectedText) {
            const range = selection.getRangeAt(0);
            const citationSpan = document.createElement('span');
            citationSpan.className = 'citation-text';
            citationSpan.textContent = selectedText;
            
            range.deleteContents();
            range.insertNode(citationSpan);
        } else {
            showToast("Select text first to add citation style", "error");
        }
    } else if (type === 'bulletList' || type === 'numberList') {
        applyBlockFormatting(type, selection);
    } else if (selection.rangeCount === 0 || selectedText === "") {
        applyFormattingToCurrentPosition(type);
    } else {
        applyFormattingToSelection(type, selection);
    }
    
    updateStats();
}

function applyBlockFormatting(type, selection) {
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const selectedText = selection.toString().trim();
        
        let formattedHTML = '';
        let wrapperTag = '';
        
        switch(type) {
            case 'quote':
                wrapperTag = 'quote-text';
                formattedHTML = selectedText ? 
                    `<div class="quote-text">${selectedText}</div>` : 
                    `<div class="quote-text">Quote text</div>`;
                break;
            case 'bulletList':
                wrapperTag = 'bullet-list';
                if (selectedText) {
                    const items = selectedText.split('\n').filter(item => item.trim());
                    formattedHTML = `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
                } else {
                    formattedHTML = `<ul><li>List item 1</li><li>List item 2</li></ul>`;
                }
                break;
            case 'numberList':
                wrapperTag = 'number-list';
                if (selectedText) {
                    const items = selectedText.split('\n').filter(item => item.trim());
                    formattedHTML = `<ol>${items.map(item => `<li>${item}</li>`).join('')}</ol>`;
                } else {
                    formattedHTML = `<ol><li>First item</li><li>Second item</li></ol>`;
                }
                break;
        }
        
        if (formattedHTML) {
            range.deleteContents();
            const fragment = document.createRange().createContextualFragment(formattedHTML);
            range.insertNode(fragment);
            
            setTimeout(() => {
                const newElement = document.querySelector(`.${wrapperTag}`) || 
                                 document.querySelector('ul, ol') || 
                                 document.querySelector('li');
                if (newElement) {
                    const newRange = document.createRange();
                    newRange.selectNodeContents(newElement);
                    selection.removeAllRanges();
                    selection.addRange(newRange);
                }
            }, 10);
        }
    }
}

function applyFormattingToCurrentPosition(type) {
    const selection = window.getSelection();
    
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const node = range.startContainer;
        
        let formattedElement = findParentWithClass(node, ['bold-text', 'italic-text', 'underline-text', 'highlight-text']);
        
        if (formattedElement) {
            const parent = formattedElement.parentNode;
            const text = formattedElement.textContent;
            const textNode = document.createTextNode(text);
            parent.replaceChild(textNode, formattedElement);
            
            const newRange = document.createRange();
            newRange.selectNodeContents(textNode);
            selection.removeAllRanges();
            selection.addRange(newRange);
        } else {
            insertFormattingTemplate(type, range);
        }
    }
}

function applyFormattingToSelection(type, selection) {
    const range = selection.getRangeAt(0);
    const selectedText = range.toString();
    
    if (!selectedText.trim()) return;
    
    let formattedElement = findParentWithClass(range.startContainer, ['bold-text', 'italic-text', 'underline-text', 'highlight-text']);
    
    if (formattedElement && formattedElement.textContent === selectedText) {
        const textNode = document.createTextNode(selectedText);
        formattedElement.parentNode.replaceChild(textNode, formattedElement);
        
        const newRange = document.createRange();
        newRange.selectNodeContents(textNode);
        selection.removeAllRanges();
        selection.addRange(newRange);
        return;
    }
    
    let formattedHTML = selectedText;
    
    switch(type) {
        case 'bold':
            formattedHTML = `<span class="bold-text">${selectedText}</span>`;
            break;
        case 'italic':
            formattedHTML = `<span class="italic-text">${selectedText}</span>`;
            break;
        case 'underline':
            formattedHTML = `<span class="underline-text">${selectedText}</span>`;
            break;
        case 'highlight':
            formattedHTML = `<span class="highlight-text">${selectedText}</span>`;
            break;
        case 'citation':
            formattedHTML = `<span class="citation-text">${selectedText}</span>`;
            break;
        case 'heading1':
            formattedHTML = `<div class="heading-1">${selectedText}</div>`;
            break;
        case 'heading2':
            formattedHTML = `<div class="heading-2">${selectedText}</div>`;
            break;
        case 'heading3':
            formattedHTML = `<div class="heading-3">${selectedText}</div>`;
            break;
        case 'quote':
            formattedHTML = `<div class="quote-text">${selectedText}</div>`;
            break;
        case 'bulletList':
            const bulletItems = selectedText.split('\n').filter(item => item.trim());
            formattedHTML = `<ul>${bulletItems.map(item => `<li>${item}</li>`).join('')}</ul>`;
            break;
        case 'numberList':
            const numberItems = selectedText.split('\n').filter(item => item.trim());
            formattedHTML = `<ol>${numberItems.map(item => `<li>${item}</li>`).join('')}</ol>`;
            break;
    }
    
    range.deleteContents();
    range.insertNode(document.createRange().createContextualFragment(formattedHTML));
}

function findParentWithClass(node, classNames) {
    while (node && node !== document.body) {
        if (node.nodeType === Node.ELEMENT_NODE) {
            for (let className of classNames) {
                if (node.classList && node.classList.contains(className)) {
                    return node;
                }
            }
        }
        node = node.parentNode;
    }
    return null;
}

function insertFormattingTemplate(type, range) {
    let templateText = '';
    let wrapperHTML = '';
    
    switch(type) {
        case 'bold':
            templateText = 'Bold text';
            wrapperHTML = `<span class="bold-text">${templateText}</span>`;
            break;
        case 'italic':
            templateText = 'Italic text';
            wrapperHTML = `<span class="italic-text">${templateText}</span>`;
            break;
        case 'underline':
            templateText = 'Underlined text';
            wrapperHTML = `<span class="underline-text">${templateText}</span>`;
            break;
        case 'highlight':
            templateText = 'Highlighted text';
            wrapperHTML = `<span class="highlight-text">${templateText}</span>`;
            break;
        case 'heading1':
            templateText = 'Heading 1';
            wrapperHTML = `<div class="heading-1">${templateText}</div>`;
            break;
        case 'heading2':
            templateText = 'Heading 2';
            wrapperHTML = `<div class="heading-2">${templateText}</div>`;
            break;
        case 'heading3':
            templateText = 'Heading 3';
            wrapperHTML = `<div class="heading-3">${templateText}</div>`;
            break;
        case 'quote':
            templateText = 'Quote text';
            wrapperHTML = `<div class="quote-text">${templateText}</div>`;
            break;
        case 'citation':
            templateText = 'Citation text';
            wrapperHTML = `<span class="citation-text">${templateText}</span>`;
            break;
        default:
            return;
    }
    
    range.deleteContents();
    const templateNode = document.createRange().createContextualFragment(wrapperHTML);
    range.insertNode(templateNode);
    
    setTimeout(() => {
        const selection = window.getSelection();
        selection.removeAllRanges();
        
        const newRange = document.createRange();
        const formattedElement = document.querySelector('.bold-text, .italic-text, .underline-text, .highlight-text, .heading-1, .heading-2, .heading-3, .quote-text, .citation-text');
        
        if (formattedElement) {
            newRange.selectNodeContents(formattedElement);
            selection.addRange(newRange);
        }
    }, 10);
}

// ===== RESEARCH TEMPLATES =====
function insertResearchElement(type) {
    const templates = {
        abstract: `<div style="font-size: 14px; line-height: 1.6;">
            <strong style="font-size: 16px;">ABSTRACT</strong><br><br>
            This paper presents a comprehensive study of [research topic]. The main contributions include [key findings]. Our results demonstrate [significant outcomes].
        </div>`,
        introduction: `<div style="font-size: 14px; line-height: 1.6;">
            <strong style="font-size: 16px;">INTRODUCTION</strong><br><br>
            [Research area] has gained significant attention in recent years due to [motivation]. Previous work has focused on [related work], but several challenges remain unsolved.
        </div>`,
        methodology: `<div style="font-size: 14px; line-height: 1.6;">
            <strong style="font-size: 16px;">METHODOLOGY</strong><br><br>
            We employed a [methodology type] approach to investigate [research question]. The experimental setup consisted of [equipment/methods used].
        </div>`,
        results: `<div style="font-size: 14px; line-height: 1.6;">
            <strong style="font-size: 16px;">RESULTS</strong><br><br>
            Our experiments yielded several key findings. As shown in Figure 1, [main result]. Statistical analysis revealed [statistical finding] (p < 0.05).
        </div>`,
        conclusion: `<div style="font-size: 14px; line-height: 1.6;">
            <strong style="font-size: 16px;">CONCLUSION</strong><br><br>
            In conclusion, this study demonstrates [main conclusion]. Future work will explore [future directions].
        </div>`,
        reference: `<div style="font-size: 12px; line-height: 1.4;">
            <strong style="font-size: 14px;">REFERENCES</strong><br><br>
            [1] Author, A. (Year). Title. <em>Journal</em>, <em>Volume</em>(Issue), pages.<br>
            [2] Author, B. (Year). Title. <em>Conference Proceedings</em>, pages.
        </div>`,
        figure: `<div style="font-size: 12px; text-align: center;">
            <strong>Figure 1:</strong> [Caption describing the figure content]
        </div>`,
        table: `<div style="font-size: 12px;">
            <strong>Table 1:</strong> [Caption describing the table content]<br><br>
            <table border="1" style="width: 100%; border-collapse: collapse;">
                <tr>
                    <th style="padding: 8px; border: 1px solid #ccc;">Column 1</th>
                    <th style="padding: 8px; border: 1px solid #ccc;">Column 2</th>
                    <th style="padding: 8px; border: 1px solid #ccc;">Column 3</th>
                </tr>
                <tr>
                    <td style="padding: 8px; border: 1px solid #ccc;">Data A</td>
                    <td style="padding: 8px; border: 1px solid #ccc;">Data B</td>
                    <td style="padding: 8px; border: 1px solid #ccc;">Data C</td>
                </tr>
                <tr>
                    <td style="padding: 8px; border: 1px solid #ccc;">Data X</td>
                    <td style="padding: 8px; border: 1px solid #ccc;">Data Y</td>
                    <td style="padding: 8px; border: 1px solid #ccc;">Data Z</td>
                </tr>
            </table>
        </div>`
    };
    
    const template = templates[type];
    if (template) {
        const editor = document.getElementById("documentContent");
        const div = document.createElement('div');
        div.innerHTML = template;
        div.className = 'research-template';
        editor.appendChild(div);
        
        const br = document.createElement('br');
        editor.appendChild(br);
        
        updateStats();
    }
}

// ===== AUTO-SAVE =====
async function autoSave() {
    const title = document.getElementById("documentTitle").value;
    const content = document.getElementById("documentContent").innerHTML;
    
    if (title.trim() && content !== lastSavedContent) {
        try {
            await DocumentManager.saveDocument(title, content);
            lastSavedContent = content;
            showSaveIndicator();
        } catch (error) {
            console.error("Auto-save failed:", error);
            showToast("Auto-save failed: " + error.message, "error");
        }
    }
}

function showSaveIndicator() {
    const indicator = document.createElement('div');
    indicator.textContent = '✓ Auto-saved';
    indicator.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #27ae60;
        color: white;
        padding: 10px 20px;
        border-radius: 5px;
        z-index: 1000;
        animation: fadeOut 2s forwards;
    `;
    document.body.appendChild(indicator);
    
    setTimeout(() => indicator.remove(), 2000);
}

// In editor.js, update the export functions:
function exportAsPlainText() {
    const title = document.getElementById("documentTitle").value || "Untitled";
    const content = document.getElementById("documentContent").innerHTML;
    
    if (!content.trim()) {
        showToast("Document is empty!", "error");
        return;
    }
    
    ExportManager.exportToPlainText(title, content);
    showToast('Downloaded as Plain Text!', 'success');
}


function exportAsHTML() {
    const title = document.getElementById("documentTitle").value || "Untitled";
    const content = document.getElementById("documentContent").innerHTML;
    
    if (!content.trim()) {
        showToast("Document is empty!", "error");
        return;
    }
    
    ExportManager.exportToHTML(title, content);
    showToast('Downloaded as HTML!', 'success');
}

function exportToPDF() {
    showToast('Opening print dialog...', 'success');
    setTimeout(() => {
        window.print();
    }, 500);
}

function exportAsLaTeX() {
    const title = document.getElementById("documentTitle").value || "Untitled";
    const content = document.getElementById("documentContent").innerHTML;
    ExportManager.exportToLaTeX(title, content);
}

function downloadFile(content, filename, mimeType) {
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

// ===== EXPOSE FUNCTIONS TO WINDOW FOR ONCLICK HANDLERS =====
window.formatText = formatText;
window.insertEquationBox = insertEquationBox;
window.closeEquationBox = closeEquationBox;
window.addToEquation = addToEquation;
window.updateEquationPreview = updateEquationPreview;
window.insertEquation = insertEquation;
window.changeFontSize = changeFontSize;
window.changeFont = changeFont;
window.insertResearchElement = insertResearchElement;
window.exportAsPlainText = exportAsPlainText;
window.exportAsHTML = exportAsHTML;
window.exportToPDF = exportToPDF;
window.exportAsLaTeX = exportAsLaTeX;
window.showToast = showToast;

console.log("Functions exposed to window:", {
    formatText: typeof window.formatText,
    insertEquationBox: typeof window.insertEquationBox,
    changeFont: typeof window.changeFont
});

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        switch(e.key.toLowerCase()) {
            case 'b':
                e.preventDefault();
                formatText('bold');
                showToast('Bold applied', 'success');
                break;
            case 'i':
                e.preventDefault();
                formatText('italic');
                showToast('Italic applied', 'success');
                break;
            case 'u':
                e.preventDefault();
                formatText('underline');
                showToast('Underline applied', 'success');
                break;
            case 's':
                e.preventDefault();
                document.getElementById("saveButton").click();
                break;
            case 'e':
                e.preventDefault();
                insertEquationBox('display');
                break;
        }
    }
});

// ===== INITIALIZATION =====

window.addEventListener("load", async () => {
    console.log("Professional research editor initialized");
    
    // Load document if docId is in URL
    const urlParams = new URLSearchParams(window.location.search);
    const docId = urlParams.get('docId');

    if (docId) {
        try {
            const docs = await DocumentManager.getDocuments();
            const doc = docs.find(d => d.id === docId);

            if (doc) {
                document.getElementById("documentTitle").value = doc.title;
                document.getElementById("documentContent").innerHTML = doc.content;

                if (window.MathJax) {
                    MathJax.typesetPromise([document.getElementById("documentContent")]).then(() => {
                        updateStats();
                    });
                } else {
                    updateStats();
                }
            }
        } catch (error) {
            console.error("Error loading document:", error);
        }
    }
    
    // Save button listener
    document.getElementById("saveButton").addEventListener("click", async () => {
        const title = document.getElementById("documentTitle").value;
        const content = document.getElementById("documentContent").innerHTML;
        
        if(title.trim() === "" || content.trim() === ""){
            showToast("Please enter both title and content.", "error");
            return;
        }
        
        try {
            await DocumentManager.saveDocument(title, content);
            showToast("Saved!", "success");
        } catch (error) {
            showToast("Error: " + error.message, "error");
        }
    });
    
    // Setup input listeners
    document.getElementById("documentContent").addEventListener("input", updateStats);
    document.getElementById("documentContent").addEventListener("input", () => {
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(autoSave, 3000);
    });
    
    // Initialize stats
    updateStats();
    
    // Setup equation input listener
    const equationInput = document.getElementById("equationInput");
    if (equationInput) {
        equationInput.addEventListener('input', updateEquationPreview);
    }
});


// ===== AI ASSISTANT CODE =====
let aiAssistant = null;

window.initAI = function() {
  aiAssistant = new AIWritingAssistant();
  document.getElementById('aiAssistantPanel').style.display = 'flex';
  showToast('AI Assistant ready!', 'success');
};

window.closeAIPanel = function() {
  document.getElementById('aiAssistantPanel').style.display = 'none';
};

window.analyzeWriting = async function() {
  console.log('=== Analyze Writing Called ===');
  
  // Initialize if needed
  if (!aiAssistant) { 
    aiAssistant = new AIWritingAssistant();
    document.getElementById('aiAssistantPanel').style.display = 'flex';
  }
  
  const text = document.getElementById('documentContent').textContent;
  
  if (text.trim().length < 50) {
    showToast('Write at least 50 characters to analyze', 'error');
    return;
  }
  
  const btn = document.getElementById('analyzeBtn');
  const div = document.getElementById('aiSuggestions');
  
  btn.disabled = true;
  btn.textContent = 'Analyzing...';
  div.innerHTML = '<div class="loading"><div class="spinner"></div><p>AI is analyzing your writing...</p></div>';
  
  try {
    console.log('Calling AI analysis...');
    const suggestions = await aiAssistant.analyzeWriting(text);
    
    console.log('Received suggestions:', suggestions);
    
    if (suggestions.length === 0) {
      div.innerHTML = '<p style="color: #27ae60; text-align: center; padding: 20px;">✓ No issues found! Your writing looks great.</p>';
    } else {
      div.innerHTML = suggestions.map(s => `
        <div class="suggestion-item">
          <div class="suggestion-type">${s.type.replace(/_/g, ' ')}</div>
          <div class="suggestion-original">❌ Original: "${s.original}"</div>
          <div class="suggestion-replacement">✓ Suggestion: "${s.suggestion}"</div>
          <p style="margin-top: 10px; color: #555;">${s.explanation}</p>
        </div>
      `).join('');
    }
    
    showToast(`Analysis complete! Found ${suggestions.length} suggestions`, 'success');
  } catch (error) {
    console.error('Analysis error:', error);
    div.innerHTML = `<p style="color: #e74c3c; padding: 20px;">Error: ${error.message}<br><br>Please try again or check console for details.</p>`;
    showToast('Analysis failed - check console', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Analyze Writing';
  }
};

// Remove the testCloudFunction - we don't need it anymore
window.testCloudFunction = null;

// ===== CITATION SYSTEM CODE =====

// Initialize citation manager
window.addEventListener('DOMContentLoaded', () => {
  citationManager = new CitationManager();
  citationManager.loadCitations();
  updateBibliography();
});

// Detect @ symbol for citation search
document.getElementById('documentContent')?.addEventListener('keyup', (e) => {
  const editor = document.getElementById('documentContent');
  const selection = window.getSelection();
  
  if (e.key === '@' || e.key === '2' && e.shiftKey) { // @ or Shift+2
    // Save cursor position
    if (selection.rangeCount > 0) {
      savedSelection = selection.getRangeAt(0).cloneRange();
    }
    
    // Open citation search
    openCitationSearch();
  }
});

// Open citation search popup
function openCitationSearch() {
  const popup = document.getElementById('citationSearchPopup');
  popup.style.display = 'flex';
  
  const input = document.getElementById('citationSearchInput');
  input.value = '';
  input.focus();
  
  const results = document.getElementById('citationResults');
  results.innerHTML = '<p class="placeholder">Type to search for papers...</p>';
}

window.closeCitationSearch = function() {
  document.getElementById('citationSearchPopup').style.display = 'none';
};

// Set search type (query vs DOI)
window.setCitationSearchType = function(type) {
  citationSearchType = type;
  
  // Update tab UI
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
  
  const input = document.getElementById('citationSearchInput');
  input.placeholder = type === 'doi' ? 'Enter DOI (e.g., 10.1234/example)' : 'Search by title, author, or keywords';
  input.focus();
};

// Citation search with debounce
document.getElementById('citationSearchInput')?.addEventListener('input', (e) => {
  const query = e.target.value.trim();
  
  clearTimeout(searchTimeout);
  
  if (query.length < 3) {
    document.getElementById('citationResults').innerHTML = '<p class="placeholder">Type at least 3 characters...</p>';
    return;
  }
  
  searchTimeout = setTimeout(async () => {
    const results = document.getElementById('citationResults');
    results.innerHTML = '<div class="citation-loading">Searching...</div>';
    
    try {
      let papers;
      
      if (citationSearchType === 'doi') {
        const paper = await citationManager.searchByDOI(query);
        papers = paper ? [paper] : [];
      } else {
        papers = await citationManager.searchPapers(query);
      }
      
      if (papers.length === 0) {
        results.innerHTML = '<p class="placeholder">No results found. Try different keywords.</p>';
        return;
      }
      
      results.innerHTML = papers.map(paper => {
        const authors = paper.authors.map(a => a.full).join(', ');
        const meta = [paper.journal, paper.year].filter(x => x).join(', ');
        
        return `
          <div class="citation-result-item" onclick="insertCitationFromSearch(${JSON.stringify(paper).replace(/"/g, '&quot;')})">
            <div class="citation-result-title">${paper.title}</div>
            <div class="citation-result-authors">${authors || 'Unknown authors'}</div>
            <div class="citation-result-meta">${meta || 'No journal/year info'}</div>
          </div>
        `;
      }).join('');
      
    } catch (error) {
      console.error('Search error:', error);
      results.innerHTML = '<p style="color: #e74c3c; padding: 20px;">Search failed. Please try again.</p>';
    }
  }, 500);
});

// Insert citation from search results
window.insertCitationFromSearch = function(paper) {
  if (!citationManager) {
    citationManager = new CitationManager();
  }
  
  // Add to citation collection
  const key = citationManager.addCitation(paper);
  
  // Format inline citation
  const inlineCitation = citationManager.formatInlineCitation(key);
  
  // Insert into editor
  const editor = document.getElementById('documentContent');
  
  // Remove the @ symbol if it exists
  if (savedSelection) {
    try {
      // Move back one character to delete the @
      const range = savedSelection.cloneRange();
      range.setStart(range.startContainer, Math.max(0, range.startOffset - 1));
      range.deleteContents();
      
      // Insert citation
      const citationSpan = document.createElement('span');
      citationSpan.className = 'inline-citation';
      citationSpan.contentEditable = 'false';
      citationSpan.textContent = inlineCitation;
      citationSpan.setAttribute('data-citation-key', key);
      
      range.insertNode(citationSpan);
      
      // Add space after citation
      const space = document.createTextNode(' ');
      range.setStartAfter(citationSpan);
      range.insertNode(space);
      range.setStartAfter(space);
      range.collapse(true);
      
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      
    } catch (error) {
      console.error('Error inserting citation:', error);
      const citationSpan = document.createElement('span');
      citationSpan.className = 'inline-citation';
      citationSpan.textContent = inlineCitation;
      citationSpan.setAttribute('data-citation-key', key);
      editor.appendChild(citationSpan);
      editor.appendChild(document.createTextNode(' '));
    }
  } else {
    const citationSpan = document.createElement('span');
    citationSpan.className = 'inline-citation';
    citationSpan.textContent = inlineCitation;
    citationSpan.setAttribute('data-citation-key', key);
    editor.appendChild(citationSpan);
    editor.appendChild(document.createTextNode(' '));
  }
  
  // Update bibliography
  updateBibliography();
  
  // Save citations
  citationManager.saveCitations();
  
  // Close popup
  closeCitationSearch();
  
  showToast('Citation added!', 'success');
  
  // Focus back on editor
  editor.focus();
};

// Change citation style
window.changeCitationStyle = function(style) {
  if (!citationManager) return;
  
  citationManager.setStyle(style);
  
  // Update all inline citations
  const citations = document.querySelectorAll('.inline-citation');
  citations.forEach(cit => {
    const key = cit.getAttribute('data-citation-key');
    if (key) {
      cit.textContent = citationManager.formatInlineCitation(key, style);
    }
  });
  
  // Update bibliography
  updateBibliography();
  
  // Save
  citationManager.saveCitations();
  
  showToast(`Citation style changed to ${style}`, 'success');
};

// Update bibliography section
function updateBibliography() {
  if (!citationManager) return;
  
  const bibliographySection = document.getElementById('bibliographySection');
  const bibliographyContent = document.getElementById('bibliographyContent');
  
  const citations = citationManager.getAllCitations();
  
  if (citations.length === 0) {
    bibliographySection.style.display = 'none';
    return;
  }
  
  bibliographySection.style.display = 'block';
  bibliographyContent.innerHTML = citationManager.generateBibliography();
}

// Export bibliography as BibTeX
window.exportBibliography = function() {
  if (!citationManager) return;
  
  const bibtex = citationManager.exportBibTeX();
  
  if (!bibtex.trim()) {
    showToast('No citations to export', 'error');
    return;
  }
  
  const blob = new Blob([bibtex], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'references.bib';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  showToast('Bibliography exported as BibTeX!', 'success');
};

// Clear all citations
window.clearBibliography = function() {
  if (!citationManager) return;
  
  if (!confirm('Are you sure you want to clear all citations? This cannot be undone.')) {
    return;
  }
  
  // Remove all inline citations from editor
  const citations = document.querySelectorAll('.inline-citation');
  citations.forEach(cit => cit.remove());
  
  // Clear citation manager
  citationManager.clearAll();
  citationManager.saveCitations();
  
  // Update bibliography
  updateBibliography();
  
  showToast('All citations cleared', 'success');
};

// ===== PDF SUMMARIZER CODE =====

// Initialize PDF summarizer
window.addEventListener('DOMContentLoaded', () => {
  pdfSummarizer = new PDFSummarizer();
  pdfSummarizer.loadSummaries();
  
  // Setup drag and drop
  const uploadArea = document.getElementById('uploadArea');
  if (uploadArea) {
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('dragover');
      
      const files = e.dataTransfer.files;
      if (files.length > 0 && files[0].type === 'application/pdf') {
        handlePDFFile(files[0]);
      } else {
        showToast('Please drop a PDF file', 'error');
      }
    });
  }
});

// Handle PDF file upload
window.handlePDFUpload = function(event) {
  const file = event.target.files[0];
  if (file && file.type === 'application/pdf') {
    handlePDFFile(file);
  } else {
    showToast('Please select a PDF file', 'error');
  }
};

// Process PDF file
async function handlePDFFile(file) {
  if (!pdfSummarizer) {
    pdfSummarizer = new PDFSummarizer();
  }
  
  // Show processing indicator
  document.getElementById('uploadArea').style.display = 'none';
  document.getElementById('summaryDisplay').style.display = 'none';
  document.getElementById('processingIndicator').style.display = 'block';
  
  try {
    // Extract text from PDF
    showToast('Extracting text from PDF...', 'success');
    const text = await pdfSummarizer.extractTextFromPDF(file);
    
    if (!text || text.trim().length < 100) {
      throw new Error('PDF appears to be empty or text could not be extracted');
    }
    
    // Summarize
    showToast('Analyzing with AI...', 'success');
    const summary = await pdfSummarizer.summarizePaper(text, file.name);
    
    // Store current summary
    currentSummary = {
      filename: file.name,
      summary: summary,
      timestamp: new Date().toISOString()
    };
    
    // Display summary
    displaySummary(currentSummary);
    
    // Save
    pdfSummarizer.saveSummaries();
    
    showToast('Summary complete!', 'success');
    
  } catch (error) {
    console.error('PDF processing error:', error);
    showToast(error.message || 'Failed to process PDF', 'error');
    
    // Reset to upload view
    document.getElementById('processingIndicator').style.display = 'none';
    document.getElementById('uploadArea').style.display = 'block';
  }
}

// Display summary in sidebar
function displaySummary(summaryData) {
  document.getElementById('processingIndicator').style.display = 'none';
  document.getElementById('uploadArea').style.display = 'none';
  document.getElementById('summaryDisplay').style.display = 'block';
  
  const content = document.getElementById('summaryContent');
  content.innerHTML = pdfSummarizer.formatSummaryHTML(summaryData);
  
  // Update history
  updateSummaryHistory();
}

// Insert citation from summary
window.insertSummaryCitation = function() {
  if (!currentSummary || !citationManager) {
    showToast('No summary or citation manager available', 'error');
    return;
  }
  
  // Extract citation info from summary
  const citationInfo = pdfSummarizer.extractCitationInfo(currentSummary);
  
  // Add to citation manager
  const key = citationManager.addCitation(citationInfo);
  const inlineCitation = citationManager.formatInlineCitation(key);
  
  // Insert into editor at cursor position
  const editor = document.getElementById('documentContent');
  const selection = window.getSelection();
  
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    
    const citationSpan = document.createElement('span');
    citationSpan.className = 'inline-citation';
    citationSpan.contentEditable = 'false';
    citationSpan.textContent = inlineCitation;
    citationSpan.setAttribute('data-citation-key', key);
    
    range.deleteContents();
    range.insertNode(citationSpan);
    
    const space = document.createTextNode(' ');
    range.setStartAfter(citationSpan);
    range.insertNode(space);
    range.setStartAfter(space);
    range.collapse(true);
    
    selection.removeAllRanges();
    selection.addRange(range);
  } else {
    const citationSpan = document.createElement('span');
    citationSpan.className = 'inline-citation';
    citationSpan.textContent = inlineCitation;
    citationSpan.setAttribute('data-citation-key', key);
    editor.appendChild(citationSpan);
    editor.appendChild(document.createTextNode(' '));
  }
  
  // Update bibliography
  updateBibliography();
  citationManager.saveCitations();
  
  showToast('Citation inserted!', 'success');
  editor.focus();
};

// Export summary
window.exportSummary = function() {
  if (!currentSummary || !pdfSummarizer) {
    showToast('No summary to export', 'error');
    return;
  }
  
  const text = pdfSummarizer.exportSummaryAsText(currentSummary.filename);
  
  if (!text) {
    showToast('Failed to export summary', 'error');
    return;
  }
  
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentSummary.filename.replace('.pdf', '')}_summary.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  showToast('Summary exported!', 'success');
};

// Clear current summary
window.clearSummary = function() {
  if (!confirm('Clear this summary? You can always re-upload the PDF.')) {
    return;
  }
  
  currentSummary = null;
  document.getElementById('summaryDisplay').style.display = 'none';
  document.getElementById('uploadArea').style.display = 'block';
  document.getElementById('pdfFileInput').value = '';
  
  showToast('Summary cleared', 'success');
};

// Toggle sidebar
window.toggleSidebar = function() {
  const sidebar = document.getElementById('pdfSidebar');
  sidebar.classList.toggle('collapsed');
};

// Update summary history
function updateSummaryHistory() {
  const historyList = document.getElementById('historyList');
  const summaries = pdfSummarizer.getAllSummaries();
  
  if (summaries.length === 0) {
    historyList.innerHTML = '<p class="history-empty">No summaries yet</p>';
    return;
  }
  
  historyList.innerHTML = summaries.slice(0, 5).map(sum => {
    const date = new Date(sum.timestamp).toLocaleDateString();
    return `
      <div class="history-item" onclick="loadSummaryFromHistory('${sum.filename}')">
        <div class="history-item-title">${sum.filename}</div>
        <div class="history-item-date">${date}</div>
      </div>
    `;
  }).join('');
}

// Load summary from history
window.loadSummaryFromHistory = function(filename) {
  const summary = pdfSummarizer.getSummary(filename);
  if (summary) {
    currentSummary = summary;
    displaySummary(summary);
    showToast('Summary loaded!', 'success');
  }
};
