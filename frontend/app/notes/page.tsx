// app/notes/page.tsx
'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import {
  FileText, Upload, Search, Filter, Trash2, Eye, Sparkles,
  FileJson, Image, File, Plus, Loader2, X, Tag, Clock
} from 'lucide-react';
import { documentsApi, summariesApi } from '@/lib/api/client';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const FILE_ICONS: Record<string, any> = {
  PDF: FileText, DOCX: FileJson, IMAGE: Image, PPTX: FileJson, TXT: File
};
const FILE_COLORS: Record<string, string> = {
  PDF: 'text-red-400 bg-red-500/10',
  DOCX: 'text-blue-400 bg-blue-500/10',
  IMAGE: 'text-purple-400 bg-purple-500/10',
  PPTX: 'text-orange-400 bg-orange-500/10',
  TXT: 'text-gray-400 bg-gray-500/10',
};
const STATUS_STYLES: Record<string, string> = {
  COMPLETED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  PROCESSING: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  PENDING: 'bg-muted text-muted-foreground border-border',
  FAILED: 'bg-red-500/10 text-red-400 border-red-500/20',
};

export default function NotesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const [showUploadZone, setShowUploadZone] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['documents', search],
    queryFn: () => documentsApi.list({ search }),
  });

  const deleteMutation = useMutation({
    mutationFn: documentsApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document deleted');
      if (selectedDoc) setSelectedDoc(null);
    },
  });

  const onDrop = useCallback(async (files: File[]) => {
    for (const file of files) {
      setUploading(true);
      setUploadProgress(0);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', file.name.replace(/\.[^/.]+$/, ''));

      try {
        await documentsApi.upload(formData);
        toast.success(`${file.name} uploaded successfully!`);
        qc.invalidateQueries({ queryKey: ['documents'] });
      } catch (err: any) {
        toast.error(err?.response?.data?.error || 'Upload failed');
      } finally {
        setUploading(false);
        setUploadProgress(0);
        setShowUploadZone(false);
      }
    }
  }, [qc]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'image/*': ['.jpg', '.jpeg', '.png', '.webp'],
      'text/plain': ['.txt'],
    },
    maxSize: 50 * 1024 * 1024,
  });

  return (
    <div className="flex h-full overflow-hidden">
      {/* List panel */}
      <div className={cn('flex flex-col h-full border-r border-border/50 bg-card/10',
        selectedDoc ? 'hidden md:flex md:w-80 lg:w-96' : 'flex-1')}>

        {/* Header */}
        <div className="p-4 border-b border-border/50 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold">Notes Library</h1>
              <p className="text-xs text-muted-foreground">{data?.total ?? 0} documents</p>
            </div>
            <button
              onClick={() => setShowUploadZone(!showUploadZone)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground
                         text-xs font-medium hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
            >
              <Plus className="h-3.5 w-3.5" /> Upload
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-8 pr-3 py-2 bg-muted/50 border border-border/50 rounded-xl text-sm
                         outline-none focus:border-primary/50 transition-colors"
            />
          </div>
        </div>

        {/* Upload zone */}
        <AnimatePresence>
          {showUploadZone && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-3 border-b border-border/50">
                <div
                  {...getRootProps()}
                  className={cn(
                    'border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all',
                    isDragActive ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-primary/50 hover:bg-accent/20'
                  )}
                >
                  <input {...getInputProps()} />
                  {uploading ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="h-6 w-6 text-primary animate-spin" />
                      <span className="text-xs text-muted-foreground">Uploading...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <span className="text-xs font-medium">
                        {isDragActive ? 'Drop files here' : 'Drag & drop or click to upload'}
                      </span>
                      <span className="text-[11px] text-muted-foreground">PDF, DOCX, PPT, Images up to 50MB</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Document list */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-3 space-y-2">
              {[1,2,3,4].map(i => <div key={i} className="h-16 rounded-xl shimmer" />)}
            </div>
          ) : data?.documents?.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center px-4">
              <FileText className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm font-medium">No documents found</p>
              <p className="text-xs text-muted-foreground mt-1">Upload your study materials to get started</p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {data?.documents?.map((doc: any) => {
                const Icon = FILE_ICONS[doc.fileType] || File;
                const colorClass = FILE_COLORS[doc.fileType] || 'text-gray-400 bg-gray-500/10';
                return (
                  <motion.button
                    key={doc.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => setSelectedDoc(doc)}
                    className={cn(
                      'w-full text-left flex items-center gap-3 p-3 rounded-xl transition-all',
                      selectedDoc?.id === doc.id
                        ? 'bg-primary/10 border border-primary/20'
                        : 'hover:bg-accent/40'
                    )}
                  >
                    <div className={cn('h-9 w-9 rounded-lg flex items-center justify-center shrink-0', colorClass)}>
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{doc.title}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={cn('text-[10px] px-1.5 py-0.5 rounded-md border font-medium', STATUS_STYLES[doc.status])}>
                          {doc.status.toLowerCase()}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selectedDoc && (
        <DocumentDetail
          doc={selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onDelete={() => deleteMutation.mutate(selectedDoc.id)}
        />
      )}
    </div>
  );
}

function DocumentDetail({ doc, onClose, onDelete }: { doc: any; onClose: () => void; onDelete: () => void }) {
  const qc = useQueryClient();
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [summary, setSummary] = useState<any>(null);

  const handleSummarize = async () => {
    setGeneratingSummary(true);
    try {
      const result = await summariesApi.create(doc.id);
      setSummary(result);
      toast.success('Summary generated!');
    } catch {
      toast.error('Failed to generate summary');
    } finally {
      setGeneratingSummary(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex-1 flex flex-col h-full overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-border/50">
        <button onClick={onClose} className="md:hidden p-2 rounded-lg hover:bg-accent transition-colors">
          <X className="h-4 w-4" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-sm truncate">{doc.title}</h2>
          <p className="text-xs text-muted-foreground">{doc.fileType} · {(doc.fileSize / 1024).toFixed(1)} KB</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleSummarize}
            disabled={generatingSummary || doc.status !== 'COMPLETED'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/20
                       text-xs font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
          >
            {generatingSummary ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Summarize
          </button>
          <button
            onClick={onDelete}
            className="p-2 rounded-lg hover:bg-red-500/10 hover:text-red-400 transition-colors text-muted-foreground"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Status */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn('text-xs px-2.5 py-1 rounded-lg border font-medium', STATUS_STYLES[doc.status])}>
            {doc.status === 'PROCESSING' && <Loader2 className="h-3 w-3 animate-spin inline mr-1" />}
            {doc.status.charAt(0) + doc.status.slice(1).toLowerCase()}
          </span>
          {doc.subject && (
            <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border border-border bg-muted/50">
              <Tag className="h-3 w-3" /> {doc.subject}
            </span>
          )}
          {doc.pageCount && (
            <span className="text-xs text-muted-foreground">{doc.pageCount} pages</span>
          )}
          {doc.embeddingsCount > 0 && (
            <span className="text-xs text-emerald-400">{doc.embeddingsCount} AI chunks</span>
          )}
        </div>

        {/* Summary */}
        {summary && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <div className="p-4 rounded-xl bg-card border border-border/50">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Summary</h3>
              <p className="text-sm leading-relaxed">{summary.shortSummary}</p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/50">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Key Points</h3>
              <ul className="space-y-1.5">
                {summary.bulletPoints?.map((point: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/50">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Key Concepts</h3>
              <div className="flex flex-wrap gap-2">
                {summary.keyConcepts?.map((concept: string, i: number) => (
                  <span key={i} className="text-xs px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20">
                    {concept}
                  </span>
                ))}
              </div>
            </div>

            {summary.examSheet && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-primary/5 to-purple-500/5 border border-primary/20">
                <h3 className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">📝 Exam Revision Sheet</h3>
                <pre className="text-xs leading-relaxed whitespace-pre-wrap font-sans">{summary.examSheet}</pre>
              </div>
            )}
          </motion.div>
        )}

        {/* Raw text preview */}
        {doc.processedText && !summary && (
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Content Preview</h3>
            <div className="p-4 rounded-xl bg-muted/30 border border-border/30 max-h-64 overflow-y-auto">
              <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {doc.processedText.slice(0, 2000)}{doc.processedText.length > 2000 ? '...' : ''}
              </p>
            </div>
          </div>
        )}

        {doc.status === 'PENDING' && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-yellow-500/5 border border-yellow-500/20">
            <Loader2 className="h-4 w-4 text-yellow-400 animate-spin shrink-0" />
            <p className="text-sm text-yellow-400">Processing your document and creating AI embeddings...</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
