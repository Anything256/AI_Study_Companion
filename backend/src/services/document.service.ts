// src/services/document.service.ts
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import Tesseract from 'tesseract.js';
import { prisma } from '../config/database';
import { cloudinary } from '../config/cloudinary';
import { documentQueue } from '../jobs/queues';
import { createEmbedding, upsertEmbeddings } from './ai.service';
import { logger } from '../utils/logger';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// ─────────────────────────────────────────────────────────────────
// TEXT EXTRACTION
// ─────────────────────────────────────────────────────────────────

export async function extractTextFromFile(
  fileBuffer: Buffer,
  fileType: string,
  mimeType: string
): Promise<{ text: string; pageCount?: number }> {
  switch (fileType.toUpperCase()) {
    case 'PDF':
      return extractFromPDF(fileBuffer);
    
    case 'DOCX':
      return extractFromDOCX(fileBuffer);
    
    case 'IMAGE':
      return extractFromImage(fileBuffer);
    
    case 'TXT':
      return { text: fileBuffer.toString('utf-8') };
    
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}

async function extractFromPDF(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
  const data = await pdf(buffer);
  return {
    text: data.text.trim(),
    pageCount: data.numpages,
  };
}

async function extractFromDOCX(buffer: Buffer): Promise<{ text: string }> {
  const result = await mammoth.extractRawText({ buffer });
  return { text: result.value.trim() };
}

async function extractFromImage(buffer: Buffer): Promise<{ text: string }> {
  const { data: { text } } = await Tesseract.recognize(buffer, 'eng', {
    logger: () => {},
  });
  return { text: text.trim() };
}

// ─────────────────────────────────────────────────────────────────
// TEXT CHUNKING
// ─────────────────────────────────────────────────────────────────

export function chunkText(
  text: string,
  chunkSize = 1000,
  overlap = 200
): string[] {
  if (text.length <= chunkSize) return [text];
  
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = start + chunkSize;
    
    // Try to break at sentence boundaries
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      const lastNewline = text.lastIndexOf('\n', end);
      const breakPoint = Math.max(lastPeriod, lastNewline);
      
      if (breakPoint > start + chunkSize / 2) {
        end = breakPoint + 1;
      }
    }
    
    chunks.push(text.slice(start, end).trim());
    start = end - overlap;
  }

  return chunks.filter(c => c.length > 50);
}

// ─────────────────────────────────────────────────────────────────
// DOCUMENT PROCESSING PIPELINE
// ─────────────────────────────────────────────────────────────────

export async function processDocument(documentId: string): Promise<void> {
  logger.info(`Processing document: ${documentId}`);

  // Update status to processing
  await prisma.document.update({
    where: { id: documentId },
    data: { status: 'PROCESSING' },
  });

  try {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) throw new Error('Document not found');
    if (!document.rawText) throw new Error('No text to process');

    // Clean and process text
    const processedText = cleanText(document.rawText);

    // Create chunks
    const chunks = chunkText(processedText);
    logger.info(`Created ${chunks.length} chunks for document ${documentId}`);

    // Create embeddings and store in Pinecone
    const chunkData = chunks.map((text, index) => ({
      id: `${documentId}_${index}`,
      text,
      index,
    }));

    await upsertEmbeddings(documentId, document.userId, chunkData);

    // Store chunks in database
    await prisma.embedding.createMany({
      data: chunks.map((text, index) => ({
        documentId,
        chunkIndex: index,
        chunkText: text,
        embedding: [], // stored in Pinecone
        pineconeId: `${documentId}_${index}`,
        tokenCount: Math.ceil(text.length / 4),
      })),
    });

    // Update document
    await prisma.document.update({
      where: { id: documentId },
      data: {
        processedText,
        status: 'COMPLETED',
        embeddingsCount: chunks.length,
      },
    });

    logger.info(`Document ${documentId} processed successfully`);
  } catch (error) {
    logger.error(`Failed to process document ${documentId}:`, error);
    
    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    
    throw error;
  }
}

function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[^\x00-\x7F]/g, ' ')
    .trim();
}

// ─────────────────────────────────────────────────────────────────
// UPLOAD TO CLOUDINARY
// ─────────────────────────────────────────────────────────────────

export async function uploadToCloudinary(
  fileBuffer: Buffer,
  fileName: string,
  userId: string
): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `study-companion/${userId}`,
        resource_type: 'raw',
        public_id: `${Date.now()}_${fileName.replace(/\s/g, '_')}`,
        use_filename: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Upload failed'));
        } else {
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      }
    );
    
    uploadStream.end(fileBuffer);
  });
}

// ─────────────────────────────────────────────────────────────────
// GET DOCUMENT CONTEXT FOR AI
// ─────────────────────────────────────────────────────────────────

export async function getDocumentContext(
  documentIds: string[],
  query: string
): Promise<string> {
  if (!documentIds.length) return '';

  // Get relevant chunks via semantic search
  const { semanticSearch } = await import('./ai.service');
  const results = await semanticSearch(query, '', documentIds, 5);

  if (!results.length) {
    // Fallback: return first portion of processed text
    const docs = await prisma.document.findMany({
      where: { id: { in: documentIds } },
      select: { title: true, processedText: true },
    });

    return docs
      .map(d => `## ${d.title}\n${d.processedText?.slice(0, 2000)}`)
      .join('\n\n---\n\n');
  }

  return results
    .map(r => r.text)
    .join('\n\n---\n\n');
}
