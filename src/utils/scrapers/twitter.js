/**
 * Twitter/X Scrapers Collection
 * Based on Lenwy's XTwitter.js
 */

import axios from 'axios';
import qs from 'qs';

const CONFIG = {
  MAX_ATTEMPTS: 3,
  TIMEOUT: 30000,
  RETRY_DELAY: 2000
};

// Helper: Get token
async function getToken(tweetUrl, attempt = 1) {
  try {
    const res = await axios.post(
      'https://x2twitter.com/api/userverify',
      qs.stringify({ url: tweetUrl }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'Accept': '*/*',
          'X-Requested-With': 'XMLHttpRequest'
        },
        timeout: CONFIG.TIMEOUT
      }
    );
    
    if (!res.data?.token) {
      throw new Error('Token not found');
    }
    
    return res.data.token;
    
  } catch (error) {
    if (attempt < CONFIG.MAX_ATTEMPTS) {
      await new Promise(resolve => setTimeout(resolve, CONFIG.RETRY_DELAY));
      return getToken(tweetUrl, attempt + 1);
    }
    throw error;
  }
}

// Helper: Get HTML
async function getHtml(cftoken, tweetUrl, attempt = 1) {
  try {
    const res = await axios.post(
      'https://x2twitter.com/api/ajaxSearch',
      qs.stringify({ q: tweetUrl, lang: 'id', cftoken }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'Accept': '*/*',
          'X-Requested-With': 'XMLHttpRequest'
        },
        timeout: CONFIG.TIMEOUT
      }
    );
    
    if (!res.data?.data) {
      throw new Error('HTML data not found');
    }

    return res.data.data;
    
  } catch (error) {
    if (attempt < CONFIG.MAX_ATTEMPTS) {
      await new Promise(resolve => setTimeout(resolve, CONFIG.RETRY_DELAY));
      return getHtml(cftoken, tweetUrl, attempt + 1);
    }
    throw error;
  }
}

// Scraper 1: X2Twitter (Primary)
export async function twitterX2Twitter(url) {
  try {
    if (!url.includes('twitter.com') && !url.includes('x.com')) {
      throw new Error('Invalid Twitter/X URL');
    }

    const cftoken = await getToken(url);
    const html = await getHtml(cftoken, url);
    
    // Extract data
    const thumbnail = html.match(/<img[^>]+src="([^"]+)"/)?.[1] || null;
    const downloads = [...html.matchAll(/<a[^>]+href="(https:\/\/dl\.snapcdn\.app\/get\?token=[^"]+)"[^>]*>(.*?)<\/a>/gs)]
      .map(m => {
        const label = m[2].replace(/<[^>]+>/g, '').trim();
        return { label, url: m[1].trim() };
      })
      .filter(x => x.label.toLowerCase().includes('mp4'));

    if (downloads.length === 0) {
      throw new Error('No videos found');
    }

    return {
      success: true,
      data: {
        thumbnail,
        videos: downloads
      }
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Scraper 2: TwitterVid (Backup)
export async function twitterVid(url) {
  try {
    const apiUrl = 'https://twittervid.com/api/twitter';
    
    const response = await axios.post(
      apiUrl,
      { url },
      {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 30000
      }
    );

    const data = response.data;

    if (!data.download || data.download.length === 0) {
      throw new Error('No videos found');
    }

    const videos = data.download.map((v, idx) => ({
      label: `Video ${v.quality || idx + 1}`,
      url: v.url,
      quality: v.quality
    }));

    return {
      success: true,
      data: {
        thumbnail: data.thumbnail || null,
        videos
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}
