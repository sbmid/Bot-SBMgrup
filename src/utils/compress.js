import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import * as logger from './logger.js';

/**
 * Compress video dengan FFmpeg
 */
export async function compressVideo(inputPath, outputPath = null, targetSizeMB = 90, progressCallback = null) {
  try {
    logger.info(`Compressing video: ${path.basename(inputPath)}`);
    
    // Check input file exists
    if (!fs.existsSync(inputPath)) {
      throw new Error('Input file tidak ditemukan');
    }
    
    // Get input file size
    const inputStats = fs.statSync(inputPath);
    const inputSizeMB = inputStats.size / (1024 * 1024);
    
    logger.info(`Input size: ${inputSizeMB.toFixed(2)} MB`);
    
    // Jika sudah di bawah target, return input path
    if (inputSizeMB <= targetSizeMB) {
      logger.info('File sudah di bawah target size, skip compress');
      return {
        success: true,
        compressedPath: inputPath,
        finalSize: inputStats.size
      };
    }
    
    // Generate output path jika tidak ada
    if (!outputPath) {
      const dir = path.dirname(inputPath);
      const ext = path.extname(inputPath);
      const basename = path.basename(inputPath, ext);
      outputPath = path.join(dir, `${basename}_compressed${ext}`);
    }
    
    // Calculate target bitrate
    const compressionRatio = targetSizeMB / inputSizeMB;
    const targetBitrate = Math.floor(1000 * compressionRatio);
    
    logger.info(`Target size: ${targetSizeMB} MB, compression ratio: ${compressionRatio.toFixed(2)}, target bitrate: ${targetBitrate}k`);
    
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          '-c:v libx264',
          '-preset fast',
          `-b:v ${targetBitrate}k`,
          '-c:a aac',
          '-b:a 128k',
          '-movflags +faststart',
          '-y'
        ])
        .output(outputPath)
        .on('start', (commandLine) => {
          logger.debug('FFmpeg command:', commandLine);
        })
        .on('progress', (progress) => {
          if (progressCallback && progress.percent) {
            progressCallback(progress.percent);
          }
          
          if (progress.percent) {
            logger.debug(`Compress progress: ${progress.percent.toFixed(1)}%`);
          }
        })
        .on('end', () => {
          if (!fs.existsSync(outputPath)) {
            return reject({
              success: false,
              error: 'Output file tidak ditemukan setelah compress'
            });
          }
          
          const outputStats = fs.statSync(outputPath);
          const outputSizeMB = outputStats.size / (1024 * 1024);
          
          logger.success(`Compressed: ${inputSizeMB.toFixed(2)} MB -> ${outputSizeMB.toFixed(2)} MB`);
          
          // Jika masih terlalu besar, compress lagi
          if (outputSizeMB > targetSizeMB && targetBitrate > 200) {
            logger.warn(`Output masih > ${targetSizeMB} MB, trying lower bitrate...`);
            
            fs.unlinkSync(outputPath);
            
            const newTargetBitrate = Math.floor(targetBitrate * 0.7);
            compressVideo(inputPath, outputPath, targetSizeMB, progressCallback)
              .then(resolve)
              .catch(reject);
            return;
          }
          
          resolve({
            success: true,
            compressedPath: outputPath,
            finalSize: outputStats.size,
            originalSize: inputStats.size
          });
        })
        .on('error', (error) => {
          logger.error('FFmpeg error:', error.message);
          
          if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
          }
          
          reject({
            success: false,
            error: error.message
          });
        })
        .run();
    });
    
  } catch (error) {
    logger.error('Compress error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Check apakah FFmpeg terinstall
 */
export async function checkFFmpeg() {
  return new Promise((resolve) => {
    ffmpeg.getAvailableFormats((err, formats) => {
      if (err) {
        logger.error('FFmpeg not found:', err.message);
        resolve(false);
      } else {
        logger.success('FFmpeg is available');
        resolve(true);
      }
    });
  });
}
