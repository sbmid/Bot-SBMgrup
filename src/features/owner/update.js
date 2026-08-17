/**
 * Auto Update Command (Owner Only)
 * Update bot dari GitHub repository tanpa stop bot
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import logger from '../../utils/logger.js';

const execAsync = promisify(exec);

export const info = {
  name: 'Update Command',
  menu: ['update'],
  case: ['update', 'gitpull', 'pull'],
  description: 'Update bot dari GitHub (git pull)',
  hidden: false,
  
  owner: true,
  premium: false,
  group: false,
  private: false,
  admin: false,
  botAdmin: false,
  
  allowPrivate: true,
};

export default async function handler(context) {
  const { sock, msg, args } = context;
  const chatId = msg.key.remoteJid;
  
  try {
    logger.info('[Update] Starting git pull...');
    
    await sock.sendMessage(chatId, {
      text: '[+] *Starting Update...*\n\n[!] Pulling latest changes from GitHub...'
    }, { quoted: msg });
    
    // Check if git repo is initialized
    try {
      await execAsync('git rev-parse --git-dir');
    } catch (error) {
      return await sock.sendMessage(chatId, {
        text: '[-] *Error*\n\nGit repository not initialized!\n\nRun: git init'
      }, { quoted: msg });
    }
    
    // Get current commit
    const { stdout: beforeCommit } = await execAsync('git rev-parse HEAD');
    const currentCommit = beforeCommit.trim().substring(0, 7);
    
    // Stash local changes (config, data, etc)
    await execAsync('git stash');
    
    // Pull from origin
    const { stdout: pullOutput, stderr: pullError } = await execAsync('git pull origin main');
    
    // Re-apply stashed changes
    try {
      await execAsync('git stash pop');
    } catch (e) {
      // Ignore stash pop errors (nothing to pop)
    }
    
    // Get new commit
    const { stdout: afterCommit } = await execAsync('git rev-parse HEAD');
    const newCommit = afterCommit.trim().substring(0, 7);
    
    // Check if updated
    if (currentCommit === newCommit) {
      await sock.sendMessage(chatId, {
        text: '[+] *Already Up-to-Date*\n\n[-] No new changes from GitHub\n[-] Current commit: ' + currentCommit
      }, { quoted: msg });
      
      logger.info('[Update] Already up-to-date');
      return;
    }
    
    // Get changed files
    const { stdout: diffOutput } = await execAsync(`git diff --name-only ${currentCommit} ${newCommit}`);
    const changedFiles = diffOutput.trim().split('\n').filter(f => f);
    
    // Check if package.json changed (need npm install)
    const needInstall = changedFiles.includes('package.json');
    
    let resultText = '[+] *Update Successful!*\n\n';
    resultText += `[-] From: ${currentCommit}\n`;
    resultText += `[-] To: ${newCommit}\n\n`;
    resultText += `[+] Changed files: ${changedFiles.length}\n\n`;
    
    if (changedFiles.length <= 10) {
      resultText += '*Files:*\n';
      changedFiles.forEach(file => {
        resultText += `  • ${file}\n`;
      });
    }
    
    if (needInstall) {
      resultText += '\n[!] package.json changed!\n';
      resultText += '[!] Run: npm install\n';
      resultText += '[!] Then restart bot\n';
    } else {
      resultText += '\n[!] Auto-reload will apply changes\n';
      resultText += '[!] No restart needed (unless core files changed)\n';
    }
    
    await sock.sendMessage(chatId, {
      text: resultText
    }, { quoted: msg });
    
    logger.success(`[Update] Updated from ${currentCommit} to ${newCommit}`);
    
    // If needed, install dependencies
    if (needInstall && args[0] === '--install') {
      await sock.sendMessage(chatId, {
        text: '[+] Installing dependencies...\n\n[!] This may take a while...'
      }, { quoted: msg });
      
      const { stdout: installOutput } = await execAsync('npm install');
      
      await sock.sendMessage(chatId, {
        text: '[+] Dependencies installed!\n\n[!] Restart bot to apply changes'
      }, { quoted: msg });
      
      logger.success('[Update] Dependencies installed');
    }
    
  } catch (error) {
    logger.error('[Update] Error:', error);
    
    let errorMsg = '[-] *Update Failed*\n\n';
    
    if (error.message.includes('CONFLICT')) {
      errorMsg += '[!] Git conflict detected!\n\n';
      errorMsg += 'Fix manually:\n';
      errorMsg += '1. git status\n';
      errorMsg += '2. Resolve conflicts\n';
      errorMsg += '3. git add .\n';
      errorMsg += '4. git commit\n';
    } else if (error.message.includes('not a git repository')) {
      errorMsg += '[!] Not a git repository!\n\n';
      errorMsg += 'Initialize:\n';
      errorMsg += '1. git init\n';
      errorMsg += '2. git remote add origin <url>\n';
      errorMsg += '3. git pull origin main\n';
    } else {
      errorMsg += `Error: ${error.message}`;
    }
    
    await sock.sendMessage(chatId, {
      text: errorMsg
    }, { quoted: msg });
  }
}
