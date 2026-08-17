/**
 * File Watcher - Auto Reload Commands
 * Watch for changes in features folder and reload commands
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { reloadCommands } from '../core/command-router.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let watchers = [];
let reloadTimeout = null;

/**
 * Start watching features folder
 */
export function startWatcher() {
  const featuresPath = path.join(__dirname, '..', 'features');
  
  console.log('[FileWatcher] Starting auto-reload...');
  
  // Watch features folder recursively
  watchDirectory(featuresPath);
  
  console.log('[FileWatcher] Watching for changes in features folder');
}

/**
 * Watch directory recursively
 */
function watchDirectory(dir) {
  try {
    const watcher = fs.watch(dir, { recursive: true }, (eventType, filename) => {
      if (!filename || !filename.endsWith('.js')) return;
      
      // Debounce reload (wait 1 second after last change)
      if (reloadTimeout) {
        clearTimeout(reloadTimeout);
      }
      
      reloadTimeout = setTimeout(async () => {
        console.log(`\n[FileWatcher] Detected change: ${filename}`);
        console.log('[FileWatcher] Reloading commands...\n');
        
        try {
          await reloadCommands();
          console.log('[FileWatcher] ✅ Commands reloaded successfully\n');
        } catch (error) {
          console.error('[FileWatcher] ❌ Reload failed:', error.message);
        }
      }, 1000);
    });
    
    watchers.push(watcher);
  } catch (error) {
    console.error('[FileWatcher] Error watching directory:', error.message);
  }
}

/**
 * Stop watching
 */
export function stopWatcher() {
  watchers.forEach(watcher => watcher.close());
  watchers = [];
  console.log('[FileWatcher] Stopped');
}
