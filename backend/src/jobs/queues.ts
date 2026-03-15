// src/jobs/queues.ts
import Bull from 'bull';
import { logger } from '../utils/logger';

export const documentQueue = new Bull('document-processing', {
  redis: {
    port: parseInt(process.env.REDIS_PORT || '6379'),
    host: process.env.REDIS_HOST || 'localhost',
    password: process.env.REDIS_PASSWORD,
  },
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
  }
});

export const emailQueue = new Bull('email-notifications', {
  redis: {
    port: parseInt(process.env.REDIS_PORT || '6379'),
    host: process.env.REDIS_HOST || 'localhost',
    password: process.env.REDIS_PASSWORD,
  }
});

// src/jobs/worker.ts
import { processDocument } from '../services/document.service';

documentQueue.process('process-document', 3, async (job) => {
  logger.info(`Processing job ${job.id}: document ${job.data.documentId}`);
  
  try {
    await processDocument(job.data.documentId);
    logger.info(`Job ${job.id} completed successfully`);
  } catch (error) {
    logger.error(`Job ${job.id} failed:`, error);
    throw error;
  }
});

documentQueue.on('completed', (job) => {
  logger.info(`Document job ${job.id} completed`);
});

documentQueue.on('failed', (job, err) => {
  logger.error(`Document job ${job.id} failed: ${err.message}`);
});

documentQueue.on('stalled', (job) => {
  logger.warn(`Document job ${job.id} stalled`);
});

logger.info('🔧 Background workers started');
