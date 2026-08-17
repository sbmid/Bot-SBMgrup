import axios from 'axios';
import fs from 'fs';
import path from 'path';
import * as logger from './logger.js';

/**
 * Download file dari URL ke local path
 */
export async function downloadFile(url, outputPath = null, timeout = 60000) {
  try {
    logger.info(`Downloading from: ${url}`);
    
    // Generate output path jika tidak ada
    if (!outputPath) {
      const tempDir = path.join(process.cwd(), 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Generate random filename
      const ext = path.extname(new URL(url).pathname) || '.mp4';
      const filename = `download_${Date.now()}_${Math.random().toString(36).substr(2, 9)}${ext}`;
      outputPath = path.join(tempDir, filename);
    }
    
    // Ensure directory exists
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Download dengan axios stream
    const response = await axios({
      method: 'get',
      url: url,
      responseType: 'stream',
      timeout: timeout,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    // Write to file
    const writer = fs.createWriteStream(outputPath);
    response.data.pipe(writer);
    
    // Track progress (optional)
    const totalSize = parseInt(response.headers['content-length'] || '0');
    let downloadedSize = 0;
    
    response.data.on('data', (chunk) => {
      downloadedSize += chunk.length;
      if (totalSize > 0) {
        const progress = ((downloadedSize / totalSize) * 100).toFixed(1);
        // logger.debug(`Download progress: ${progress}%`);
      }
    });
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => {
        const stats = fs.statSync(outputPath);
        const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
        logger.success(`Downloaded: ${fileSizeMB} MB -> ${path.basename(outputPath)}`);
        
        resolve({
          success: true,
          filePath: outputPath,
          fileSize: stats.size
        });
      });
      
      writer.on('error', (error) => {
        logger.error('Download write error:', error.message);
        
        // Cleanup file jika error
        if (fs.existsSync(outputPath)) {
          fs.unlinkSync(outputPath);
        }
        
        reject({
          success: false,
          error: error.message
        });
      });
      
      response.data.on('error', (error) => {
        logger.error('Download stream error:', error.message);
        writer.close();
        
        // Cleanup file jika error
        if (fs.existsSync(outputPath)) {
          fs.unlinkSync(outputPath);
        }
        
        reject({
          success: false,
          error: error.message
        });
      });
    });
    
  } catch (error) {
    logger.error('Download error:', error.message);
    
    // Cleanup file jika ada
    if (outputPath && fs.existsSync(outputPath)) {
      fs.unlinkSync(outputPath);
    }
    
    return {
      success: false,
      error: error.message
    };
  }
}
