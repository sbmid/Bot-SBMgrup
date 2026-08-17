import fs from 'fs';
import path from 'path';
import * as logger from './logger.js';

/**
 * Scan temp folder untuk list semua files
 */
export function scanTempFiles(tempDir = null) {
  try {
    if (!tempDir) {
      tempDir = path.join(process.cwd(), 'temp');
    }
    
    if (!fs.existsSync(tempDir)) {
      logger.warn('Temp directory tidak ditemukan');
      return [];
    }
    
    const files = fs.readdirSync(tempDir);
    const fileList = [];
    const now = Date.now();
    
    for (const file of files) {
      // Skip .gitkeep
      if (file === '.gitkeep') continue;
      
      const filePath = path.join(tempDir, file);
      
      try {
        const stats = fs.statSync(filePath);
        
        // Skip directories
        if (stats.isDirectory()) continue;
        
        const age = now - stats.mtimeMs;
        
        fileList.push({
          name: file,
          path: filePath,
          size: stats.size,
          age: age,
          ageHours: (age / (1000 * 60 * 60)).toFixed(1)
        });
      } catch (error) {
        logger.warn(`Error reading file ${file}:`, error.message);
      }
    }
    
    return fileList;
    
  } catch (error) {
    logger.error('Error scanning temp files:', error.message);
    return [];
  }
}

/**
 * Delete files berdasarkan umur
 */
export async function deleteOldFiles(maxAgeDays = 1, tempDir = null) {
  try {
    const files = scanTempFiles(tempDir);
    const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
    
    let deletedCount = 0;
    let freedSize = 0;
    let errors = 0;
    
    for (const file of files) {
      if (file.age > maxAgeMs) {
        try {
          fs.unlinkSync(file.path);
          deletedCount++;
          freedSize += file.size;
          logger.debug(`Deleted: ${file.name} (age: ${file.ageHours}h)`);
        } catch (error) {
          logger.warn(`Failed to delete ${file.name}:`, error.message);
          errors++;
        }
      }
    }
    
    const freedSizeMB = (freedSize / (1024 * 1024)).toFixed(2);
    logger.info(`Deleted ${deletedCount} old files (${freedSizeMB} MB)`);
    
    return {
      deletedCount,
      freedSize,
      errors
    };
    
  } catch (error) {
    logger.error('Error deleting old files:', error.message);
    return {
      deletedCount: 0,
      freedSize: 0,
      errors: 1
    };
  }
}

/**
 * Delete semua files di temp folder
 */
export async function clearAllTemp(tempDir = null) {
  try {
    const files = scanTempFiles(tempDir);
    
    let deletedCount = 0;
    let freedSize = 0;
    let errors = 0;
    
    for (const file of files) {
      try {
        fs.unlinkSync(file.path);
        deletedCount++;
        freedSize += file.size;
        logger.debug(`Deleted: ${file.name}`);
      } catch (error) {
        logger.warn(`Failed to delete ${file.name}:`, error.message);
        errors++;
      }
    }
    
    const freedSizeMB = (freedSize / (1024 * 1024)).toFixed(2);
    logger.info(`Cleared temp: ${deletedCount} files (${freedSizeMB} MB)`);
    
    return {
      deletedCount,
      freedSize,
      freedSizeMB: parseFloat(freedSizeMB),
      errors
    };
    
  } catch (error) {
    logger.error('Error clearing temp:', error.message);
    return {
      deletedCount: 0,
      freedSize: 0,
      freedSizeMB: 0,
      errors: 1
    };
  }
}

/**
 * Delete single file dengan safety check
 */
export function deleteFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      logger.debug(`Deleted file: ${path.basename(filePath)}`);
      return true;
    }
    return false;
  } catch (error) {
    logger.warn(`Failed to delete file ${path.basename(filePath)}:`, error.message);
    return false;
  }
}
