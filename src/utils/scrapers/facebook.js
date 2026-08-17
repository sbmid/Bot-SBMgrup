/**
 * Facebook Scrapers Collection
 * Based on Lenwy's Facebook.js
 */

import axios from 'axios';

// Scraper 1: FDownloader (Primary)
export async function fbdlFDownloader(url) {
  try {
    if (!url) {
      throw new Error('URL not provided');
    }

    const payload = `k_exp=1772790093&k_token=a05d35a89af44686321f826fc3bae460cfffd48b6997edc85ad3d240650f6965&q=${encodeURIComponent(url)}`;

    const { data } = await axios.post(
      'https://v3.fdownloader.net/api/ajaxSearch',
      payload,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'Accept': '*/*',
          'Origin': 'https://fdownloader.net',
          'Referer': 'https://fdownloader.net/id',
          'User-Agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
        },
        timeout: 30000
      }
    );

    if (!data.status) {
      throw new Error('Failed to fetch data from server');
    }

    const html = data.data;

    const links = [
      ...html.matchAll(/https:\/\/dl\.snapcdn\.app\/download\?token=[^"]+/g),
    ];

    if (!links.length) {
      throw new Error('Video not found');
    }

    const result = links.map((v, i) => ({
      quality: i === 0 ? '720p' : '360p',
      url: v[0],
    }));

    return {
      success: true,
      data: {
        videos: result
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Scraper 2: SaveFrom (Backup)
export async function fbdlSaveFrom(url) {
  try {
    const apiUrl = 'https://v3.savefrom.net/api/ajaxSearch';
    
    const response = await axios.post(
      apiUrl,
      new URLSearchParams({
        q: url,
        lang: 'en'
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 30000
      }
    );

    const data = response.data;

    if (data.status !== 'ok' || !data.data) {
      throw new Error('Invalid API response');
    }

    // Parse HTML
    const html = data.data;
    const videoMatches = [...html.matchAll(/href="([^"]+)"[^>]*>Download\s+(\d+p)/g)];

    if (videoMatches.length === 0) {
      throw new Error('No videos found');
    }

    const result = videoMatches.map(m => ({
      quality: m[2],
      url: m[1]
    }));

    return {
      success: true,
      data: {
        videos: result
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}
