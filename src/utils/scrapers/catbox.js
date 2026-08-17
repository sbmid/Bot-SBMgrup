/**
 * SBMgrup Bot - Catbox.moe Uploader
 * Upload files to catbox.moe hosting
 * 
 * Based on Lenwy's implementation
 * Adapted for SBMgrup Bot
 */

import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import fetch from 'node-fetch';

/**
 * Upload buffer to catbox.moe
 * @param {Buffer} inputBuffer - File buffer
 * @param {string} filename - Filename with extension
 * @returns {Promise<string>} - Catbox.moe URL
 */
export default async function catboxUpload(inputBuffer, filename = 'file.bin') {
  let tempFilePath = null;

  try {
    // Create temp file
    tempFilePath = path.join(
      process.cwd(),
      'temp',
      'upload_' + Date.now() + '_' + filename
    );
    
    // Ensure temp folder exists
    const tempDir = path.dirname(tempFilePath);
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    await fs.promises.writeFile(tempFilePath, inputBuffer);

    // Upload to catbox
    const form = new FormData();
    form.append('fileToUpload', fs.createReadStream(tempFilePath));
    form.append('reqtype', 'fileupload');

    const res = await fetch('https://catbox.moe/user/api.php', {
      method: 'POST',
      body: form,
    });

    const data = await res.text();

    // Cleanup temp file
    await fs.promises.unlink(tempFilePath);

    if (data.startsWith('https://')) {
      return data;
    } else {
      throw new Error(`Catbox API error: ${data}`);
    }
  } catch (error) {
    // Cleanup on error
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      await fs.promises
        .unlink(tempFilePath)
        .catch((err) => console.error('Failed to delete temp file:', err));
    }
    
    console.error('[catbox] Upload error:', error.message);
    throw new Error('Failed to upload to Catbox: ' + error.message);
  }
}
