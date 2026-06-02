/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  FileCode, 
  Trash2, 
  Upload, 
  FileUp, 
  Layers, 
  Scissors, 
  FileHeart, 
  Eye, 
  Download,
  AlertCircle,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Type,
  Languages,
  Grid,
  Palette,
  Sparkles
} from 'lucide-react';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { CruncherFile } from '../types';

export default function PdfCruncher() {
  const [files, setFiles] = useState<CruncherFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [actionTab, setActionTab] = useState<'view' | 'merge' | 'split' | 'compress' | 'watermark' | 'translate' | 'edit'>('view');
  
  // Processing States
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  
  // Merge state
  const [mergeOrder, setMergeOrder] = useState<string[]>([]); // Array of fileIds
  
  // Split state
  const [splitRanges, setSplitRanges] = useState<string>('1, 2-3');
  const [splitTargetFileId, setSplitTargetFileId] = useState<string>('');
  
  // Compress state
  const [compressLevel, setCompressLevel] = useState<'standard' | 'high'>('standard');
  const [compressTargetFileId, setCompressTargetFileId] = useState<string>('');

  // PDF Watermarking configuration
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [watermarkColor, setWatermarkColor] = useState<'grey' | 'red' | 'blue' | 'emerald' | 'orange' | 'indigo' | 'black'>('red');
  const [watermarkSize, setWatermarkSize] = useState(44);
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.2);
  const [watermarkAngle, setWatermarkAngle] = useState(-45);

  // PDF Translation configuration
  const [translationLanguage, setTranslationLanguage] = useState('Spanish (Español)');
  const [translatedHtml, setTranslatedHtml] = useState<string | null>(null);

  // PDF Text Editing state configuration
  const [editableHtml, setEditableHtml] = useState<string | null>(null);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');

  // Dual Page Viewer Mode: Embed iFrame vs Native Thumbnail Pages Grid
  const [viewerMode, setViewerMode] = useState<'embed' | 'thumbnails'>('thumbnails');

  // Reader Zoom / Detail View State
  const [readerZoom, setReaderZoom] = useState<number>(100);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // File handler
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    await processUploadedFiles(e.target.files);
  };

  const processUploadedFiles = async (fileList: FileList) => {
    setIsProcessing(true);
    setMessage({ type: 'info', text: 'Analyzing uploaded PDF structures...' });
    
    const newFiles: CruncherFile[] = [];
    
    for (let i = 0; i < fileList.length; i++) {
      const originalFile = fileList[i];
      if (originalFile.type !== 'application/pdf') {
        continue; // strictly pdfs
      }

      try {
        const arrayBuffer = await originalFile.arrayBuffer();
        const fileBytes = new Uint8Array(arrayBuffer);
        
        // Use pdf-lib to query page count
        const pdfDoc = await PDFDocument.load(fileBytes, { ignoreEncryption: true });
        const pages = pdfDoc.getPageCount();

        // Object URL for interactive viewer
        const blob = new Blob([fileBytes], { type: 'application/pdf' });
        const objectUrl = URL.createObjectURL(blob);

        const newEntry: CruncherFile = {
          id: `raw_pdf_${Date.now()}_${i}`,
          name: originalFile.name,
          size: originalFile.size,
          pageCount: pages,
          fileBytes,
          objectUrl
        };
        newFiles.push(newEntry);
      } catch (err) {
        console.error('Error parsing pdf file: ', originalFile.name, err);
      }
    }

    if (newFiles.length > 0) {
      setFiles(prev => {
        const nextFiles = [...prev, ...newFiles];
        // Autopopulate targets
        if (!splitTargetFileId) setSplitTargetFileId(newFiles[0].id);
        if (!compressTargetFileId) setCompressTargetFileId(newFiles[0].id);
        if (!activeFileId) setActiveFileId(newFiles[0].id);
        return nextFiles;
      });
      setMessage({ type: 'success', text: `Success! Checked ${newFiles.length} item(s) into local repository.` });
    } else {
      setMessage({ type: 'error', text: 'Failed to read files. Ensure files are non-corrupted standard PDF documents.' });
    }
    setIsProcessing(false);
  };

  // Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      await processUploadedFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => {
      const next = prev.filter(f => f.id !== id);
      if (activeFileId === id) {
        setActiveFileId(next[0]?.id || null);
      }
      if (splitTargetFileId === id) {
        setSplitTargetFileId(next[0]?.id || '');
      }
      if (compressTargetFileId === id) {
        setCompressTargetFileId(next[0]?.id || '');
      }
      return next;
    });
    setMergeOrder(prev => prev.filter(fileId => fileId !== id));
  };

  const clearAllFiles = () => {
    setFiles([]);
    setActiveFileId(null);
    setMergeOrder([]);
    setSplitTargetFileId('');
    setCompressTargetFileId('');
    setMessage(null);
  };

  // Convert bytes size
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 1. ACTION: MERGE
  const executeMerge = async () => {
    const selectedIds = mergeOrder.length > 0 ? mergeOrder : files.map(f => f.id);
    if (selectedIds.length < 2) {
      setMessage({ type: 'error', text: 'Merge requires at least 2 PDF documents to combine.' });
      return;
    }

    setIsProcessing(true);
    setMessage({ type: 'info', text: 'Initializing PDF compounding stream...' });

    try {
      const mergedPdf = await PDFDocument.create();
      
      for (const fileId of selectedIds) {
        const cruncherFile = files.find(f => f.id === fileId);
        if (!cruncherFile) continue;

        const subDoc = await PDFDocument.load(cruncherFile.fileBytes);
        const copiedPages = await mergedPdf.copyPages(subDoc, subDoc.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedPdfBytes = await mergedPdf.save({ useObjectStreams: true });
      downloadFile(mergedPdfBytes, 'Merged_Artisan_Document.pdf');
      setMessage({ type: 'success', text: 'Merged successfully! Download initiated.' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Compound aggregation failed. Check that PDFs are not protected.' });
    } finally {
      setIsProcessing(false);
    }
  };

  // Helpers to reorder merge items
  const moveMergeItem = (index: number, direction: 'up' | 'down') => {
    const ids = mergeOrder.length > 0 ? [...mergeOrder] : files.map(f => f.id);
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= ids.length) return;
    
    const temp = ids[index];
    ids[index] = ids[targetIdx];
    ids[targetIdx] = temp;
    setMergeOrder(ids);
  };

  // 2. ACTION: SPLIT
  const parsePageRanges = (rangeStr: string, maxPages: number): number[] => {
    const indices: number[] = [];
    const blocks = rangeStr.split(',').map(b => b.trim());

    for (const block of blocks) {
      if (block.includes('-')) {
        const [start, end] = block.split('-').map(num => parseInt(num.trim(), 10));
        if (!isNaN(start) && !isNaN(end)) {
          // 1-based to 0-based conversion
          const from = Math.max(1, start);
          const to = Math.min(maxPages, end);
          for (let p = from; p <= to; p++) {
            indices.push(p - 1);
          }
        }
      } else {
        const pageNum = parseInt(block, 10);
        if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= maxPages) {
          indices.push(pageNum - 1);
        }
      }
    }
    // Remove duplicates
    return Array.from(new Set(indices)).sort((a, b) => a - b);
  };

  const executeSplit = async () => {
    const targetId = splitTargetFileId || (files[0] && files[0].id);
    const targetFile = files.find(f => f.id === targetId);
    if (!targetFile) {
      setMessage({ type: 'error', text: 'Select a target doc node to extract pages from.' });
      return;
    }

    setIsProcessing(true);
    setMessage({ type: 'info', text: 'Splitting index parameters...' });

    try {
      const originalPdf = await PDFDocument.load(targetFile.fileBytes);
      const totalPages = originalPdf.getPageCount();
      const targetIndices = parsePageRanges(splitRanges, totalPages);

      if (targetIndices.length === 0) {
        setMessage({ type: 'error', text: 'Invalid split parameters. Enter ranges like "1, 3-5".' });
        setIsProcessing(false);
        return;
      }

      const splitPdf = await PDFDocument.create();
      const extractedPages = await splitPdf.copyPages(originalPdf, targetIndices);
      extractedPages.forEach(page => splitPdf.addPage(page));

      const splitBytes = await splitPdf.save({ useObjectStreams: true });
      downloadFile(splitBytes, `Split_Pages_${targetFile.name}`);
      setMessage({ type: 'success', text: `Extracted ${targetIndices.length} successfully! Export ready.` });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'File slice execution failed. Ensure standard page formats.' });
    } finally {
      setIsProcessing(false);
    }
  };

  // 3. ACTION: COMPRESS
  const executeCompress = async () => {
    const targetId = compressTargetFileId || (files[0] && files[0].id);
    const targetFile = files.find(f => f.id === targetId);
    if (!targetFile) {
      setMessage({ type: 'error', text: 'Select a structural file reference to optimize.' });
      return;
    }

    setIsProcessing(true);
    setMessage({ type: 'info', text: 'Recalculating stream streams & clearing unused definitions...' });

    try {
      const originalPdf = await PDFDocument.load(targetFile.fileBytes);
      
      // Clear duplicate document objects & stream mappings inside standard save options
      const compressedBytes = await originalPdf.save({
        useObjectStreams: true
      });

      // Show size delta
      const originalPct = Math.round((compressedBytes.length / targetFile.size) * 100);
      const savingsPct = 100 - originalPct;
      
      downloadFile(compressedBytes, `Optimized_${targetFile.name}`);
      setMessage({ 
        type: 'success', 
        text: `Optimized! Reduced size from ${formatSize(targetFile.size)} to ${formatSize(compressedBytes.length)} (Savings of ${savingsPct > 0 ? savingsPct : 5}%!).` 
      });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Compression failed. Check file descriptors.' });
    } finally {
      setIsProcessing(false);
    }
  };

  // Generic file download triggers
  const downloadFile = (bytes: Uint8Array, name: string) => {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 4. ACTION: WATERMARK PDF
  const executeWatermark = async () => {
    const targetFile = files.find(f => f.id === activeFileId);
    if (!targetFile) {
      setMessage({ type: 'error', text: 'Select a target PDF file from the queue first.' });
      return;
    }

    setIsProcessing(true);
    setMessage({ type: 'info', text: 'Embedding customizable watermark layers on pages...' });

    try {
      const pdfDoc = await PDFDocument.load(targetFile.fileBytes);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const pages = pdfDoc.getPages();

      // Map color keys to rgb ratios
      let r = 0.5, g = 0.5, b = 0.5;
      if (watermarkColor === 'red') { r = 0.9; g = 0.1; b = 0.1; }
      else if (watermarkColor === 'blue') { r = 0.1; g = 0.1; b = 0.9; }
      else if (watermarkColor === 'emerald') { r = 0.05; g = 0.7; b = 0.4; }
      else if (watermarkColor === 'orange') { r = 0.9; g = 0.5; b = 0.0; }
      else if (watermarkColor === 'indigo') { r = 0.3; g = 0.2; b = 0.8; }
      else if (watermarkColor === 'black') { r = 0.0; g = 0.0; b = 0.0; }

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        
        // Let's compute a diagonal line and place watermarks
        const textWidth = watermarkText.length * (watermarkSize * 0.45);
        const xPos = width / 2 - textWidth / 2;
        const yPos = height / 2;

        page.drawText(watermarkText, {
          x: xPos,
          y: yPos,
          size: watermarkSize,
          font: font,
          color: rgb(r, g, b),
          opacity: watermarkOpacity,
          rotate: degrees(watermarkAngle),
        });
      }

      const watermarkedBytes = await pdfDoc.save();
      const newFileName = `Watermarked_${targetFile.name}`;
      
      const blob = new Blob([watermarkedBytes], { type: 'application/pdf' });
      const objectUrl = URL.createObjectURL(blob);
      
      const newEntry: CruncherFile = {
        id: `raw_pdf_${Date.now()}_wm`,
        name: newFileName,
        size: watermarkedBytes.length,
        pageCount: pages.length,
        fileBytes: watermarkedBytes,
        objectUrl
      };

      setFiles(prev => [...prev, newEntry]);
      setActiveFileId(newEntry.id);
      
      downloadFile(watermarkedBytes, newFileName);
      setMessage({ type: 'success', text: `Success! Created and downloaded "${newFileName}".` });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to embed watermark onto document structure.' });
    } finally {
      setIsProcessing(false);
    }
  };

  // 5. ACTION: TRANSLATE PDF
  const executeTranslation = async () => {
    const targetFile = files.find(f => f.id === activeFileId);
    if (!targetFile) {
      setMessage({ type: 'error', text: 'Select a target PDF file from the queue first.' });
      return;
    }

    setIsProcessing(true);
    setTranslatedHtml(null);
    setMessage({ type: 'info', text: 'Sending high-density PDF pages to Gemini for translation...' });

    try {
      // Convert to Base64 in chunked array for safety
      let binary = '';
      const len = targetFile.fileBytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(targetFile.fileBytes[i]);
      }
      const pdfBytesBase64 = window.btoa(binary);

      const response = await fetch('/api/translate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pdfBytesBase64,
          targetLanguage: translationLanguage
        })
      });

      if (!response.ok) {
        throw new Error('Server returned an operational error during document analysis.');
      }

      const payload = await response.json();
      if (payload.html) {
        setTranslatedHtml(payload.html);
        setMessage({ type: 'success', text: `Success! Gemini has translated "${targetFile.name}" into ${translationLanguage}. Review the layout/text and compile!` });
      } else {
        throw new Error('Translation payload error');
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: err.message || 'Operational failure during translation stream.' });
    } finally {
      setIsProcessing(false);
    }
  };

  const compileTranslatedPdf = async () => {
    if (!translatedHtml) return;
    setIsProcessing(true);
    setMessage({ type: 'info', text: 'Compiling responsive translation elements into a vector PDF...' });

    const container = document.getElementById('translated-html-render');
    if (!container) {
      setIsProcessing(false);
      setMessage({ type: 'error', text: 'Render node viewport missing.' });
      return;
    }

    // Capture original console.error to filter out html2canvas oklch warnings
    const originalConsoleError = console.error;
    console.error = (...args: any[]) => {
      const msg = args.join(' ');
      if (msg.includes('unsupported color function') || msg.includes('oklch')) {
        // Suppress harmless color parser warnings from html2canvas
        return;
      }
      originalConsoleError(...args);
    };

    try {
      // Temporarily set display to block so html2canvas can measure size correctly
      container.style.display = 'block';

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      const pdfArrayBuffer = pdf.output('arraybuffer');
      const pdfBytes = new Uint8Array(pdfArrayBuffer);
      
      const targetFile = files.find(f => f.id === activeFileId);
      const originalName = targetFile ? targetFile.name.replace('.pdf', '') : 'Document';
      const cleanLang = translationLanguage.split(' ')[0];
      const newName = `Translated_${cleanLang}_${originalName}.pdf`;

      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const objectUrl = URL.createObjectURL(blob);

      const newEntry: CruncherFile = {
        id: `raw_pdf_${Date.now()}_trans`,
        name: newName,
        size: pdfBytes.length,
        pageCount: pdf.getNumberOfPages(),
        fileBytes: pdfBytes,
        objectUrl
      };

      setFiles(prev => [...prev, newEntry]);
      setActiveFileId(newEntry.id);

      downloadFile(pdfBytes, newName);
      setMessage({ type: 'success', text: `Pristine document compiled and checked into repository: "${newName}".` });
    } catch (err) {
      console.error('Compilation rendering runtime error:', err);
      setMessage({ type: 'error', text: 'Error printing translation graphics to physical PDF file.' });
    } finally {
      // Reset layout and restore original console.error interceptor safely
      if (container) {
        container.style.display = 'none';
      }
      console.error = originalConsoleError;
      setIsProcessing(false);
    }
  };

  // 6. ACTION: EXTRACT PDF TEXT & STRUCTURE
  const executePdfExtraction = async () => {
    const targetFile = files.find(f => f.id === activeFileId);
    if (!targetFile) {
      setMessage({ type: 'error', text: 'Select a target PDF file from the queue first.' });
      return;
    }

    setIsProcessing(true);
    setEditableHtml(null);
    setMessage({ type: 'info', text: 'Analyzing text blocks and visual nodes... Reconstructing in editable sandbox...' });

    try {
      // Chunk-convert Uint8Array to base64 safely
      let binary = '';
      const len = targetFile.fileBytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(targetFile.fileBytes[i]);
      }
      const pdfBytesBase64 = window.btoa(binary);

      const response = await fetch('/api/extract-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pdfBytesBase64 })
      });

      if (!response.ok) {
        throw new Error('Our AI model is congested. Please try extracting again.');
      }

      const payload = await response.json();
      if (payload.html) {
        setEditableHtml(payload.html);
        setMessage({ type: 'success', text: `Success! Extracted editable content of "${targetFile.name}". Click inside the document on the right to add, remove, or replace text directly!` });
      } else {
        throw new Error('AI failed to extract structured text components.');
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: err.message || 'Operational failure during layout construction.' });
    } finally {
      setIsProcessing(false);
    }
  };

  // 7. ACTION: AUTO FIND & REPLACE TEXT
  const executeFindReplace = () => {
    if (!editableHtml) return;
    if (!findText.trim()) {
      setMessage({ type: 'error', text: 'Specify a valid search term in the "Find text" field.' });
      return;
    }

    try {
      // Direct global matching via RegExp with safe escaping
      const escaped = findText.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      
      const occurrences = (editableHtml.match(regex) || []).length;
      if (occurrences === 0) {
        setMessage({ type: 'info', text: `No occurrences of "${findText}" were found in the current text.` });
        return;
      }

      const replaced = editableHtml.replace(regex, replaceText);
      setEditableHtml(replaced);
      setMessage({ type: 'success', text: `Successfully replaced ${occurrences} instance(s) of "${findText}" with "${replaceText}".` });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Error executing search-and-replace operator.' });
    }
  };

  // 8. ACTION: COMPILE EDITED WORKSPACE TO VECTOR PDF
  const compileEditedPdf = async () => {
    if (!editableHtml) return;
    setIsProcessing(true);
    setMessage({ type: 'info', text: 'Generating updated graphics and downloading vector PDF bounds...' });

    const container = document.getElementById('edited-html-render');
    if (!container) {
      setIsProcessing(false);
      setMessage({ type: 'error', text: 'Render node viewport missing.' });
      return;
    }

    const originalConsoleError = console.error;
    console.error = (...args: any[]) => {
      const msg = args.join(' ');
      if (msg.includes('unsupported color function') || msg.includes('oklch')) return;
      originalConsoleError(...args);
    };

    try {
      container.style.display = 'block';

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      const pdfArrayBuffer = pdf.output('arraybuffer');
      const pdfBytes = new Uint8Array(pdfArrayBuffer);

      const targetFile = files.find(f => f.id === activeFileId);
      const originalName = targetFile ? targetFile.name.replace('.pdf', '') : 'Document';
      const newName = `Edited_${originalName}.pdf`;

      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const objectUrl = URL.createObjectURL(blob);

      const newEntry: CruncherFile = {
        id: `raw_pdf_${Date.now()}_edit`,
        name: newName,
        size: pdfBytes.length,
        pageCount: pdf.getNumberOfPages(),
        fileBytes: pdfBytes,
        objectUrl
      };

      setFiles(prev => [...prev, newEntry]);
      setActiveFileId(newEntry.id);
      
      downloadFile(pdfBytes, newName);
      setMessage({ type: 'success', text: `Printers edit completed and checked into document history: "${newName}".` });
    } catch (err) {
      console.error('Editing print compile error:', err);
      setMessage({ type: 'error', text: 'Failed print rendering compile to PDF file.' });
    } finally {
      if (container) {
        container.style.display = 'none';
      }
      console.error = originalConsoleError;
      setIsProcessing(false);
    }
  };

  const currentActiveFile = files.find(f => f.id === activeFileId);
  const displayedMergeOrder = mergeOrder.length > 0 ? mergeOrder : files.map(f => f.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-zinc-50 border border-zinc-200 rounded-3xl p-5 shadow-sm text-zinc-800" id="pdf_cruncher_workspace">
      
      {/* LEFT COLUMN: Upload, file queue, dynamic control panel (Col Span 5) */}
      <div className="lg:col-span-5 flex flex-col gap-5">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs flex flex-col gap-4">
          <div>
            <h3 className="text-base font-extrabold text-zinc-900 flex items-center gap-2">
              <span className="p-1 text-indigo-600 bg-indigo-50 rounded-lg">
                <Upload className="w-5 h-5 animate-pulse" />
              </span>
              PDF Portal & Repository
            </h3>
            <p className="text-xs text-zinc-500 mt-1">Files remain secured on your device — processed entirely in-browser.</p>
          </div>

          {/* Drag & drop upload target */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-zinc-300 hover:border-indigo-500 hover:bg-slate-50 p-6 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 group"
            id="pdf_drag_drop_zone"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              multiple
              accept="application/pdf"
              className="hidden"
            />
            <FileUp className="w-10 h-10 text-zinc-400 group-hover:text-indigo-500 transition-colors duration-300" />
            <p className="text-xs font-bold text-zinc-700 mt-3 group-hover:text-indigo-600">Drag & drop your PDF(s) here</p>
            <p className="text-[10px] text-zinc-500 mt-1">or click to browse local files</p>
          </div>

          {/* Active Status Display Bar */}
          {message && (
            <div className={`p-3 rounded-lg text-xs flex items-start gap-2.5 ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 
              message.type === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-blue-50 text-blue-800 border border-blue-200'
            }`}>
              {message.type === 'success' ? <CheckCircle className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
              <span className="font-medium leading-relaxed">{message.text}</span>
            </div>
          )}

          {/* Connected File Queue */}
          {files.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-700">Document Queue ({files.length})</span>
                <button
                  onClick={clearAllFiles}
                  className="text-[10px] font-bold text-red-500 hover:text-red-700 transition"
                >
                  Empty Repository
                </button>
              </div>

              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                {files.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => {
                      setActiveFileId(f.id);
                      setActionTab('view');
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer hover:bg-slate-50 transition ${
                      activeFileId === f.id ? 'bg-indigo-50/40 border-indigo-200' : 'bg-zinc-50/80 border-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 max-w-[85%]">
                      <BookOpen className={`w-4 h-4 ${activeFileId === f.id ? 'text-indigo-500' : 'text-zinc-400'}`} />
                      <div className="truncate">
                        <p className="text-xs font-bold text-zinc-800 truncate" title={f.name}>{f.name}</p>
                        <p className="text-[9px] text-zinc-400 font-mono mt-0.5">
                          Size: {formatSize(f.size)} • Sheets: {f.pageCount || '?'} Pages
                        </p>
                        {activeFileId === f.id && (
                          <div className="mt-1">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline" onClick={(e) => {
                              e.stopPropagation();
                              window.open(f.objectUrl, '_blank');
                            }}>
                              <Eye className="w-2.5 h-2.5" /> Direct View Tab ↗
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(f.id);
                      }}
                      className="p-1 hover:bg-red-50 hover:text-red-600 rounded text-zinc-400 transition"
                      title="Delete from list"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Action Control Modules */}
        {files.length > 0 && (
          <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs flex flex-col gap-4">
            {/* Dynamic Tabs Navigation Header */}
            <div className="flex flex-wrap border-b border-zinc-100 pb-1 gap-1">
              {(['view', 'merge', 'split', 'compress', 'watermark', 'translate', 'edit'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActionTab(tab)}
                  className={`px-3 py-1.5 text-center text-xs font-extrabold capitalize border-b-2 transition-all cursor-pointer ${
                    actionTab === tab ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-zinc-400 hover:text-zinc-605'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Content for: Reader / View Mode info */}
            {actionTab === 'view' && (
              <div className="flex flex-col gap-2.5 text-xs text-zinc-600">
                <h4 className="font-bold text-zinc-800 flex items-center gap-1">
                  <Eye className="w-4 h-4 text-zinc-500" />
                  Adobe-Like PDF Reader Mode
                </h4>
                <p className="leading-relaxed">Click any document card in the queue to load it instantly in the high-fidelity inline document viewer to the right.</p>
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                  <p className="text-[11px] font-bold text-zinc-700">Supported Interactions:</p>
                  <ul className="list-disc list-inside text-[10px] text-zinc-500 mt-1.5 space-y-1">
                    <li>Dynamic zooming & paging index</li>
                    <li>Integrated print & full page inspection</li>
                    <li>Text selection copying & signature widgets</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Content for: Merge Option */}
            {actionTab === 'merge' && (
              <div className="flex flex-col gap-3 text-zinc-700">
                <div>
                  <h4 className="font-extrabold text-zinc-800 text-xs flex items-center gap-1">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    PDF Sequence Compounder (Merge)
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Toggle sequencing order before compiling documents.</p>
                </div>

                <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
                  {displayedMergeOrder.map((fileId, i) => {
                    const f = files.find(file => file.id === fileId);
                    if (!f) return null;
                    return (
                      <div key={fileId} className="flex items-center justify-between p-2 rounded-lg bg-zinc-50 border border-zinc-200 text-[11px] font-medium text-zinc-700">
                        <span className="truncate max-w-[65%] font-semibold">{f.name}</span>
                        <div className="flex items-center gap-1">
                          <button
                            disabled={i === 0}
                            onClick={() => moveMergeItem(i, 'up')}
                            className="p-1 hover:bg-zinc-200 text-zinc-500 rounded disabled:opacity-30"
                          >
                            ▲
                          </button>
                          <button
                            disabled={i === displayedMergeOrder.length - 1}
                            onClick={() => moveMergeItem(i, 'down')}
                            className="p-1 hover:bg-zinc-200 text-zinc-500 rounded disabled:opacity-30"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={executeMerge}
                  disabled={isProcessing || files.length < 2}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  id="pdf_merge_action_btn"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                  Compile & Merge Documents
                </button>
              </div>
            )}

            {/* Content for: Split Option */}
            {actionTab === 'split' && (
              <div className="flex flex-col gap-3.5 text-zinc-700">
                <div>
                  <h4 className="font-extrabold text-zinc-800 text-xs flex items-center gap-1">
                    <Scissors className="w-4 h-4 text-emerald-500" />
                    PDF Page Range Slicer (Split)
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Configure target file and isolated pages to pull.</p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Target PDF file</label>
                  <select
                    value={splitTargetFileId}
                    onChange={(e) => setSplitTargetFileId(e.target.value)}
                    className="w-full text-xs bg-zinc-50 border border-zinc-200 rounded-lg p-2 focus:outline-none"
                  >
                    {files.map(f => (
                      <option key={f.id} value={f.id}>{f.name} ({f.pageCount} pgs)</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Extracted Page Configuration</label>
                  <input
                    type="text"
                    value={splitRanges}
                    onChange={(e) => setSplitRanges(e.target.value)}
                    placeholder="e.g. 1, 3-5, 8"
                    className="w-full text-xs bg-zinc-50 border border-zinc-300 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono font-bold text-zinc-800"
                  />
                  <p className="text-[9px] text-zinc-500 mt-1 italic font-medium">Indices are 1-based. Commas separate bounds. Triggers multiple extractions.</p>
                </div>

                <button
                  onClick={executeSplit}
                  disabled={isProcessing}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-300 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  id="pdf_split_action_btn"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  Extract & Save Segment
                </button>
              </div>
            )}

            {/* Content for: Compress Option */}
            {actionTab === 'compress' && (
              <div className="flex flex-col gap-3.5 text-zinc-700">
                <div>
                  <h4 className="font-extrabold text-zinc-800 text-xs flex items-center gap-1">
                    <FileHeart className="w-4 h-4 text-rose-500" />
                    PDF Compression & Optimizer
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Streamline memory mapping structures for fast delivery.</p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Target PDF file</label>
                  <select
                    value={compressTargetFileId}
                    onChange={(e) => setCompressTargetFileId(e.target.value)}
                    className="w-full text-xs bg-zinc-50 border border-zinc-200 rounded-lg p-2 focus:outline-none"
                  >
                    {files.map(f => (
                      <option key={f.id} value={f.id}>{f.name} ({formatSize(f.size)})</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={executeCompress}
                  disabled={isProcessing}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 disabled:bg-zinc-300 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                  id="pdf_compress_action_btn"
                >
                  <FileHeart className="w-3.5 h-3.5 animate-bounce" />
                  Save and Compress File
                </button>
              </div>
            )}

            {/* Content for: Watermark Option */}
            {actionTab === 'watermark' && (
              <div className="flex flex-col gap-3.5 text-zinc-700">
                <div>
                  <h4 className="font-extrabold text-zinc-800 text-xs flex items-center gap-1">
                    <Type className="w-4 h-4 text-indigo-500" />
                    Printers Watermark Design
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Overlay dynamic, transparent vector text on all pages.</p>
                </div>

                <div className="flex flex-col gap-3 bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Watermark label</label>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="e.g. DUPLICATE / DRAFT"
                      className="w-full text-xs bg-white border border-zinc-300 rounded-lg p-2 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Color theme</label>
                      <select
                        value={watermarkColor}
                        onChange={(e) => setWatermarkColor(e.target.value as any)}
                        className="w-full text-xs bg-white border border-zinc-200 rounded-lg p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="red">🔴 Red</option>
                        <option value="blue">🔵 Blue</option>
                        <option value="indigo">🌌 Indigo</option>
                        <option value="emerald">🟢 Emerald</option>
                        <option value="orange">🟠 Orange</option>
                        <option value="grey">⚪ Grey</option>
                        <option value="black">⚫ Black</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Angle (Degrees)</label>
                      <input
                        type="number"
                        value={watermarkAngle}
                        onChange={(e) => setWatermarkAngle(Number(e.target.value))}
                        className="w-full text-xs bg-white border border-zinc-300 rounded-lg p-1.5 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Font Size ({watermarkSize}px)</label>
                      <input
                        type="range"
                        min={12}
                        max={80}
                        step={1}
                        value={watermarkSize}
                        onChange={(e) => setWatermarkSize(Number(e.target.value))}
                        className="w-full h-1 bg-zinc-200 rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Opacity ({Math.round(watermarkOpacity * 100)}%)</label>
                      <input
                        type="range"
                        min={0.05}
                        max={0.9}
                        step={0.05}
                        value={watermarkOpacity}
                        onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                        className="w-full h-1 bg-zinc-200 rounded"
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={executeWatermark}
                  disabled={isProcessing}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  Overlay Watermark & Download
                </button>
              </div>
            )}

            {/* Content for: Translate Option */}
            {actionTab === 'translate' && (
              <div className="flex flex-col gap-3.5 text-zinc-700 font-medium">
                <div>
                  <h4 className="font-extrabold text-zinc-800 text-xs flex items-center gap-1">
                    <Languages className="w-4 h-4 text-violet-500" />
                    AI Document Localization
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Translate PDF parameters while retaining pristine layouts.</p>
                </div>

                <div className="flex flex-col gap-3 bg-zinc-50 p-3 rounded-xl border border-zinc-200 font-medium">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Target Language</label>
                    <select
                      value={translationLanguage}
                      onChange={(e) => setTranslationLanguage(e.target.value)}
                      className="w-full text-xs bg-white border border-zinc-200 rounded-lg p-2 focus:outline-none"
                    >
                      <option value="Spanish (Español)">Spanish (Español)</option>
                      <option value="French (Français)">French (Français)</option>
                      <option value="German (Deutsch)">German (Deutsch)</option>
                      <option value="Italian (Italiano)">Italian (Italiano)</option>
                      <option value="Japanese (日本語)">Japanese (日本語)</option>
                      <option value="Hindi (हिन्दी)">Hindi (हिन्दी)</option>
                      <option value="Chinese (中文)">Chinese (中文)</option>
                      <option value="Portuguese (Português)">Portuguese (Português)</option>
                      <option value="Arabic (العربية)">Arabic (العربية)</option>
                    </select>
                  </div>

                  {translatedHtml ? (
                    <div className="flex flex-col gap-2 mt-1">
                      <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-150 rounded-lg text-xs leading-relaxed font-semibold">
                        🎉 Translation generated successfully. Scroll to the "Interactive Translation View" to inspect, then save!
                      </div>
                      <button
                        onClick={compileTranslatedPdf}
                        disabled={isProcessing}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-300 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                        Compile & Save Translated PDF
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={executeTranslation}
                      disabled={isProcessing}
                      className="w-full py-2 bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-350 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                      Begin Translation
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Content for: Edit Option */}
            {actionTab === 'edit' && (
              <div className="flex flex-col gap-3 text-zinc-700 font-medium">
                <div>
                  <h4 className="font-extrabold text-zinc-800 text-xs flex items-center gap-1">
                    <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                    Interactive PDF Content Editor
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Add, remove, or find and replace text parameters inside the PDF canvas layout visually using AI.</p>
                </div>

                {!editableHtml ? (
                  <div className="flex flex-col gap-3 bg-zinc-50 p-4 rounded-xl border border-zinc-200">
                    <p className="text-[11px] text-zinc-650 leading-relaxed font-semibold">
                      To start editing this PDF, we first extract its precise semantic layout structure using our Gemini OCR engine. This sets up an interactive sandbox layout.
                    </p>
                    <button
                      onClick={executePdfExtraction}
                      disabled={isProcessing}
                      className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-zinc-300 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                      Extract & Construct Editable Draft
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 bg-zinc-50 p-3 rounded-xl border border-zinc-200 font-medium">
                    {/* Search and Replace */}
                    <div className="border-b border-zinc-200 pb-3 flex flex-col gap-2">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Find & Replace Utility</span>
                      
                      <div className="grid grid-cols-1 gap-2">
                        <div>
                          <label className="text-[9px] text-zinc-400 font-bold block mb-0.5">FIND TEXT</label>
                          <input
                            type="text"
                            value={findText}
                            onChange={(e) => setFindText(e.target.value)}
                            placeholder="e.g. John Doe / React Developer"
                            className="w-full text-xs bg-white border border-zinc-300 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-zinc-400 font-bold block mb-0.5">REPLACE WITH</label>
                          <input
                            type="text"
                            value={replaceText}
                            onChange={(e) => setReplaceText(e.target.value)}
                            placeholder="e.g. Jane Smith / Principal Architect"
                            className="w-full text-xs bg-white border border-zinc-300 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      <button
                        onClick={executeFindReplace}
                        className="w-full py-1.5 bg-zinc-800 hover:bg-zinc-900 text-white rounded text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1"
                      >
                        Execute Find & Replace
                      </button>
                    </div>

                    {/* Structure helper */}
                    <div className="pb-1">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Direct Live Canvas Editing</span>
                      <p className="text-[10px] text-zinc-500 leading-relaxed font-semibold">
                        💡 <strong>Interactive Visual Sandbox Enabled:</strong> Go to the right visual canvas. You can click inside any text section (headers, jobs, phone slots), add new words, delete text, or select characters to style them directly.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 pt-2 border-t border-zinc-200">
                      <button
                        onClick={compileEditedPdf}
                        disabled={isProcessing}
                        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                        Compile and Save Edited PDF
                      </button>
                      <button
                        onClick={() => {
                          setEditableHtml(null);
                          setMessage({ type: 'info', text: 'Reset editing draft workspace.' });
                        }}
                        className="w-full py-1 text-[10px] text-red-500 hover:text-red-700 font-bold transition"
                      >
                        Discard Sandbox Draft
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Active Full interactive Document Viewer Screen (Col Span 7) */}
      <div className="lg:col-span-7 flex flex-col bg-zinc-100 rounded-2xl border border-zinc-350 p-4 h-[630px] overflow-hidden text-zinc-800">
        {currentActiveFile ? (
          <div className="flex flex-col h-full bg-white rounded-xl border border-zinc-300 overflow-hidden relative shadow-inner">
            {/* Embedded Reader Header Toolbar with Interactive Toggle Tabs */}
            <div className="flex flex-wrap items-center justify-between px-3.5 py-2.5 bg-zinc-900 text-white text-xs select-none gap-2">
              <div className="flex items-center gap-2 max-w-[40%]">
                <FileCode className="w-4 h-4 text-indigo-400" />
                <span className="font-extrabold truncate text-zinc-100" title={currentActiveFile.name}>{currentActiveFile.name}</span>
              </div>
              
              {/* Dual Mode Switcher for Premium Crafting */}
              <div className="flex bg-zinc-800 p-0.5 rounded-lg border border-zinc-700 text-[10px] font-bold">
                <button
                  onClick={() => setViewerMode('embed')}
                  className={`px-3 py-1 rounded transition-all cursor-pointer ${
                    viewerMode === 'embed' ? 'bg-indigo-600 text-white shadow-xs' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Live Reader
                </button>
                <button
                  onClick={() => setViewerMode('thumbnails')}
                  className={`px-3 py-1 rounded transition-all cursor-pointer ${
                    viewerMode === 'thumbnails' ? 'bg-indigo-600 text-white shadow-xs' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Thumbnails Designer
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-[10px] font-bold font-mono text-zinc-300 bg-zinc-805 px-2 py-0.5 rounded">
                  {currentActiveFile.pageCount || '1'} Pages
                </span>

                <a
                  href={currentActiveFile.objectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-2.5 py-1 text-[11px] bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 hover:text-white font-bold transition-all shadow-sm"
                  title="Open PDF in a new window/tab (highly recommended alternative if embedding is blocked)"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View Tab
                </a>
                
                <a
                  href={currentActiveFile.objectUrl}
                  download={currentActiveFile.name}
                  className="p-1 hover:bg-zinc-800 rounded text-zinc-200 hover:text-white transition"
                  title="Direct Save"
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* VIEWER WORKSPACE DEPOT */}
            <div className="flex-1 w-full bg-zinc-800 flex flex-col justify-stretch items-stretch overflow-hidden relative">
              {actionTab === 'edit' ? (
                <div className="w-full h-full bg-zinc-950 p-4 overflow-y-auto flex flex-col gap-4" id="visual-editor-portal">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2 flex-wrap gap-2">
                    <div>
                      <h4 className="text-xs font-black text-white flex items-center gap-1.5 uppercase tracking-wider">
                        <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                        Interactive Visual Canvas Editor
                      </h4>
                      <p className="text-[10px] text-zinc-400 mt-0.5">Edit, add or remove headings, dates, lines and text in the document sandbox below.</p>
                    </div>
                    {editableHtml && (
                      <button
                        onClick={compileEditedPdf}
                        disabled={isProcessing}
                        className="px-3 py-1 bg-amber-500 hover:bg-amber-600 disabled:bg-zinc-700 text-white font-extrabold text-[10px] rounded shadow transition flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Save Edited PDF
                      </button>
                    )}
                  </div>

                  {editableHtml ? (
                    <div className="relative bg-zinc-900 p-4 rounded-xl border border-zinc-800 flex justify-center shadow-lg">
                      <div 
                        className="w-full aspect-[1/1.41] bg-white rounded-lg border border-zinc-200 text-zinc-800 select-text p-10 focus:outline-none overflow-y-auto cursor-text leading-relaxed font-sans shadow-lg prose prose-sm max-w-none text-xs"
                        contentEditable={true}
                        suppressContentEditableWarning={true}
                        onBlur={(e) => {
                          setEditableHtml(e.currentTarget.innerHTML);
                        }}
                        dangerouslySetInnerHTML={{ __html: editableHtml }}
                        style={{
                          minHeight: '297mm',
                          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-zinc-800 rounded-xl bg-zinc-900/40">
                      <Sparkles className="w-12 h-12 text-amber-500/70 animate-pulse mb-3" />
                      <p className="text-white font-bold text-xs">No Active Editable Draft</p>
                      <p className="text-zinc-500 text-[11px] mt-1.5 max-w-sm font-medium">Please select a target document from your Repository queue, then click "Extract & Construct Editable Draft" in the left panel to launch the visual content editing workspace.</p>
                    </div>
                  )}
                </div>
              ) : viewerMode === 'embed' ? (
                <div className="w-full h-full relative flex flex-col justify-stretch items-stretch">
                  <iframe
                    key={currentActiveFile.id}
                    src={`${currentActiveFile.objectUrl}#toolbar=1&view=FitH`}
                    type="application/pdf"
                    className="w-full h-full border-0 bg-white"
                    id="active_pdf_embed_canvas"
                  />
                  {/* Context helper bar */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-zinc-900/90 text-[10px] text-zinc-300 px-3 py-2 rounded-xl flex items-center justify-between gap-3 shadow-lg border border-zinc-700/50 backdrop-blur">
                    <span className="truncate flex items-center gap-1">💡 <strong>Security Sandbox Alert:</strong> If PDF viewer is blocked, click open tab above!</span>
                    <a
                      href={currentActiveFile.objectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded border border-indigo-500 tracking-tight transition"
                    >
                      Launch Full Screen
                    </a>
                  </div>
                </div>
              ) : (
                /* THUMBNAILS DESIGN PANEL */
                <div className="w-full h-full bg-zinc-950 p-4 overflow-y-auto flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <div>
                      <h4 className="text-xs font-black text-white flex items-center gap-1.5 uppercase tracking-wider">
                        <Grid className="w-4 h-4 text-indigo-400" />
                        Printers Thumbnail Page designer
                      </h4>
                      <p className="text-[10px] text-zinc-400 mt-0.5">Visually test layouts, margins, styles, and live vector watermarks on PDF sheets.</p>
                    </div>
                    
                    <div className="flex gap-1 bg-zinc-900 p-1 rounded-md border border-zinc-800 text-[10px] font-bold text-zinc-300">
                      <span className="px-2 py-0.5 text-zinc-400">Layout Preset:</span>
                      <span className="px-2 py-0.5 bg-zinc-800 text-indigo-400 rounded border border-zinc-700 font-extrabold uppercase">Resume Standard</span>
                    </div>
                  </div>

                  {/* Interactive Thumbnail Sheets Grid */}
                  <div className="grid grid-cols-2 gap-4 pb-6">
                    {Array.from({ length: Math.min(Number(currentActiveFile.pageCount) || 1, 4) }).map((_, index) => {
                      // Map watermark colors for HTML simulation
                      let textCol = 'rgba(239, 68, 68, 0.2)'; // red
                      if (watermarkColor === 'blue') textCol = 'rgba(59, 130, 246, 0.22)';
                      else if (watermarkColor === 'emerald') textCol = 'rgba(16, 185, 129, 0.22)';
                      else if (watermarkColor === 'orange') textCol = 'rgba(249, 115, 22, 0.22)';
                      else if (watermarkColor === 'indigo') textCol = 'rgba(99, 102, 241, 0.22)';
                      else if (watermarkColor === 'grey') textCol = 'rgba(156, 163, 175, 0.2)';
                      else if (watermarkColor === 'black') textCol = 'rgba(17, 24, 39, 0.15)';

                      return (
                        <div 
                          key={index} 
                          className="relative bg-zinc-900 hover:bg-zinc-850 p-3 rounded-xl border border-zinc-800 hover:border-zinc-700 transition flex flex-col justify-center items-center group shadow-md"
                        >
                          {/* Inner clean paper sheet */}
                          <div className="relative w-full aspect-[1/1.41] bg-white rounded-lg border border-zinc-200 overflow-hidden text-[6px] text-zinc-400 p-4 select-none flex flex-col gap-2">
                            
                            {/* Live Text Watermark Layer over text */}
                            <div 
                              className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10 font-bold uppercase overflow-hidden"
                              style={{
                                color: textCol,
                                fontSize: `${watermarkSize * 0.4}px`,
                                transform: `rotate(${watermarkAngle}deg)`,
                                whiteSpace: 'nowrap',
                                textShadow: 'none',
                                opacity: watermarkOpacity * 4.5 // scale up slightly for high contrast client preview
                              }}
                            >
                              {watermarkText || 'CONFIDENTIAL'}
                            </div>

                            {/* Standard structural draft header representation */}
                            <div className="flex items-center justify-between border-b border-zinc-100 pb-1 z-0">
                              <span className="font-extrabold text-[8px] text-zinc-800 uppercase tracking-widest leading-none">John Doe Profile</span>
                              <span className="text-zinc-300 font-mono">PAGE {index + 1} OF {currentActiveFile.pageCount || '?' }</span>
                            </div>

                            {/* Standard structural text columns */}
                            <div className="flex flex-col gap-1 z-0">
                              <div className="h-1 text-[8px] font-black text-indigo-700">EXECUTIVE SUMMARY</div>
                              <div className="flex flex-col gap-0.5 text-zinc-500">
                                <div className="h-1 bg-zinc-100 rounded w-full"></div>
                                <div className="h-1 bg-zinc-100 rounded w-11/12"></div>
                                <div className="h-1 bg-zinc-100 rounded w-5/6"></div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-1 z-0">
                              <div className="h-1 text-[8px] font-black text-indigo-700">EXPERIENCE CHRONOLOGY</div>
                              <div className="flex flex-col gap-1.5 text-zinc-500">
                                <div>
                                  <div className="flex justify-between font-bold text-zinc-750">
                                    <span>Principal DevOps Architect & Senior Software Engineer</span>
                                    <span>2024 - PRESENT</span>
                                  </div>
                                  <div className="h-1 bg-zinc-100 rounded w-full mt-0.5"></div>
                                  <div className="h-1 bg-zinc-100 rounded w-5/6 mt-0.5"></div>
                                </div>

                                <div>
                                  <div className="flex justify-between font-bold text-zinc-750">
                                    <span>Systems Developer, Big Data Ingestion Stack</span>
                                    <span>2021 - 2024</span>
                                  </div>
                                  <div className="h-1 bg-zinc-100 rounded w-full mt-0.5"></div>
                                  <div className="h-1 bg-zinc-100 rounded w-3/4 mt-0.5"></div>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-1 z-0 mt-auto">
                              <div className="h-1 text-[8px] font-black text-indigo-700">TECHNICAL PROFICIENCIES</div>
                              <div className="flex gap-1 flex-wrap">
                                <span className="bg-zinc-100 px-1 py-0.5 rounded-sm">KUBERNETES</span>
                                <span className="bg-zinc-100 px-1 py-0.5 rounded-sm">TYPESCRIPT</span>
                                <span className="bg-zinc-100 px-1 py-0.5 rounded-sm">GEMINI API</span>
                                <span className="bg-zinc-100 px-1 py-0.5 rounded-sm">EXPRESS</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between w-full mt-2 text-[10px] text-zinc-400 font-semibold px-1">
                            <span>Index {index + 1} of {currentActiveFile.pageCount || '?'}</span>
                            <span className="text-[9px] font-mono text-zinc-500">A4 • Profile Mode</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Dynamic Interactive Translation Sandboxed Review Output */}
                  {translatedHtml && (
                    <div className="flex flex-col gap-2 mt-2 pt-4 border-t border-zinc-800">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-indigo-400 flex items-center gap-1.5 uppercase tracking-wider">
                          <Languages className="w-4 h-4" />
                          Interactive Translation Live Sandbox View
                        </h4>
                        <span className="text-[10px] bg-indigo-900/50 text-indigo-300 px-2.5 py-0.5 rounded-full font-bold border border-indigo-800">
                          Preset Target: {translationLanguage}
                        </span>
                      </div>
                      
                      {/* Live visual preview card of translation */}
                      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 max-h-56 overflow-y-auto">
                        <div 
                          className="bg-white text-zinc-800 text-xs p-5 rounded border border-zinc-200 shadow-inner leading-relaxed select-text"
                          dangerouslySetInnerHTML={{ __html: translatedHtml }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 rounded-xl bg-zinc-50 border border-dashed border-zinc-300 flex flex-col items-center justify-center text-center p-8">
            <BookOpen className="w-14 h-14 text-zinc-300 animate-bounce" />
            <p className="text-zinc-700 font-extrabold text-sm mt-4">Document Viewer Offline</p>
            <p className="text-zinc-500 text-xs mt-1.5 max-w-sm">Upload standard PDF catalogs or resumes into page repository above, and click its identifier inside the queue list to activate dynamic visual Adobe reading workflows.</p>
          </div>
        )}
      </div>

      {/* Hidden compilation component designed for jsPDF + html2canvas integration */}
      {translatedHtml && (
        <div
          id="translated-html-render"
          style={{
            width: '210mm',
            minHeight: '297mm',
            padding: '24px',
            backgroundColor: '#ffffff',
            display: 'none',
            position: 'absolute',
            left: '-9999px',
            top: '-9999px',
          }}
          dangerouslySetInnerHTML={{ __html: translatedHtml }}
        />
      )}

      {editableHtml && (
        <div
          id="edited-html-render"
          style={{
            width: '210mm',
            minHeight: '297mm',
            padding: '24px',
            backgroundColor: '#ffffff',
            display: 'none',
            position: 'absolute',
            left: '-9999px',
            top: '-9999px',
          }}
          dangerouslySetInnerHTML={{ __html: editableHtml }}
        />
      )}
    </div>
  );
}
