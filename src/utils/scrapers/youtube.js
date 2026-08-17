/**
 * YouTube Scrapers Collection
 * Multiple scrapers for fallback system
 * 
 * Based on Lenwy's YtDown.js
 * Adapted for SBMgrup Bot
 */

import axios from 'axios';
import crypto from 'crypto';

// Scraper 1: RapidAPI (Primary)
export async function ytdlRapidAPI(url) {
  try {
    const RAPIDAPI_KEY = '6fabfe3ba0msha10853256d5c5f9p1c1247jsnf1625ea46cb6';
    
    if (!/^https?:\/\//i.test(url)) {
      throw new Error('Invalid URL');
    }

    const patterns = [
      /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    ];

    const id = patterns.find((p) => p.test(url))?.exec(url)?.[1];
    if (!id) throw new Error('Failed to extract video ID');

    const { data } = await axios.get(
      'https://ytstream-download-youtube-videos.p.rapidapi.com/dl?id=' + id,
      {
        headers: {
          'x-rapidapi-host': 'ytstream-download-youtube-videos.p.rapidapi.com',
          'x-rapidapi-key': RAPIDAPI_KEY,
        },
        timeout: 15000,
      }
    );
    
    if (!data) throw new Error('No data from API');
    
    return {
      success: true,
      data: {
        title: data.title,
        thumbnail: data.thumb,
        video: data.link || data.video,
        audio: data.audio,
        duration: data.duration
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Scraper 2: SaveTube (Backup)
export async function ytdlSaveTube(url) {
  try {
    if (!/^https?:\/\//i.test(url)) {
      throw new Error('Invalid URL');
    }

    const id = [
      /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    ]
      .find((p) => p.test(url))
      ?.[Symbol.match](url)?.[1];

    if (!id) throw new Error('Failed to extract video ID');

    const api = axios.create({
      headers: {
        'content-type': 'application/json',
        'origin': 'https://yt.savetube.me',
        'user-agent': 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36',
      },
    });

    const {
      data: { cdn },
    } = await axios.get('https://media.savetube.vip/api/random-cdn');

    const {
      data: { data: encryptedData },
    } = await api.post('https://' + cdn + '/v2/info', { url });

    const encrypted = Buffer.from(encryptedData, 'base64');

    const decipher = crypto.createDecipheriv(
      'aes-128-cbc',
      Buffer.from('C5D58EF67A7584E4A29F6C35BBC4EB12', 'hex'),
      encrypted.slice(0, 16)
    );

    const decrypted = JSON.parse(
      Buffer.concat([
        decipher.update(encrypted.slice(16)),
        decipher.final(),
      ]).toString()
    );

    const {
      data: {
        data: { downloadUrl },
      },
    } = await api.post('https://' + cdn + '/download', {
      id,
      downloadType: 'audio',
      quality: '128',
      key: decrypted.key,
    });

    const duration =
      Math.floor(decrypted.duration / 60).toString().padStart(2, '0') +
      ':' +
      (decrypted.duration % 60).toString().padStart(2, '0');

    return {
      success: true,
      data: {
        title: decrypted.title,
        thumbnail: decrypted.thumbnail,
        audio: downloadUrl,
        duration
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Helper: Extract JSON from YouTube HTML
function extractJson(html, varName) {
  const regex = new RegExp('var ' + varName + '\\s*=\\s*(\\{[\\s\\S]*?\\});', 's');
  const match = html.match(regex);
  if (!match?.[1]) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

// Helper: Safe text extraction
function safeText(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  if (obj.simpleText) return obj.simpleText;
  if (obj.runs) return obj.runs.map((v) => v.text).join('');
  return '';
}

// Search and play (for query-based download)
async function searchFirstVideo(query) {
  const BASE_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  };
  
  const url = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
  const { data: html } = await axios.get(url, { headers: BASE_HEADERS, timeout: 15000 });
  const data = extractJson(html, 'ytInitialData');
  if (!data) throw new Error('ytInitialData not found');
  
  const sections =
    data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
      ?.sectionListRenderer?.contents || [];
  let video = null;
  for (const section of sections) {
    const items = section?.itemSectionRenderer?.contents || [];
    video = items.find((x) => x.videoRenderer)?.videoRenderer;
    if (video) break;
  }
  if (!video) throw new Error('No video found');
  
  return {
    videoId: video.videoId,
    title: safeText(video.title),
    channel: safeText(video.ownerText) || safeText(video.longBylineText),
    views: safeText(video.viewCountText) || safeText(video.shortViewCountText),
    thumbnail: video.thumbnail?.thumbnails?.at(-1)?.url,
  };
}

// YouTube Play (search + download)
export async function ytplay(query) {
  try {
    const meta = await searchFirstVideo(query);
    const watchUrl = 'https://www.youtube.com/watch?v=' + meta.videoId;
    
    // Try SaveTube first for ytplay
    let result = await ytdlSaveTube(watchUrl);
    
    if (!result.success) {
      // Fallback to RapidAPI
      result = await ytdlRapidAPI(watchUrl);
    }
    
    if (result.success) {
      return {
        success: true,
        data: {
          ...result.data,
          title: meta.title,
          channel: meta.channel,
          views: meta.views,
          url: watchUrl
        }
      };
    }
    
    throw new Error('All download methods failed');
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}
