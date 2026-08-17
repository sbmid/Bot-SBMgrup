/**
 * Instagram Scrapers Collection
 * Based on Lenwy's snapinsta.js
 */

import axios from 'axios';

const headers = {
  accept: '*/*',
  'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
  origin: 'https://snapinsta.to',
  referer: 'https://snapinsta.to/en/instagram-photo-downloader',
  'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/537.36 (KHTML, like Gecko) CriOS/135.0.7049.83 Mobile/15E148 Safari/604.1',
  'x-requested-with': 'XMLHttpRequest',
};

const proxy = (url) => `https://cors.siputzx.my.id/${url}`;

// Scraper 1: Snapinsta (Primary)
export async function igdlSnapinsta(url) {
  try {
    const verify = await axios.post(
      proxy('https://snapinsta.to/api/userverify'),
      new URLSearchParams({ url }),
      { headers, timeout: 30000 }
    );

    const verifyData = verify.data;
    const cftoken = verifyData?.token || verifyData?.cftoken;

    if (!cftoken) {
      throw new Error('Token not found');
    }

    const search = await axios.post(
      proxy('https://snapinsta.to/api/ajaxSearch'),
      new URLSearchParams({
        q: url,
        t: 'media',
        v: 'v2',
        lang: 'en',
        cftoken,
      }),
      { headers, timeout: 30000 }
    );

    const json = search.data;

    let decoded = '';

    global.eval = (code) => {
      decoded = code;
    };

    Function(json.data)();

    const htmlMatch = decoded.match(/innerHTML\s*=\s*"([\s\S]*?)";/);

    if (!htmlMatch) {
      throw new Error('HTML not found');
    }

    const html = JSON.parse(`"${htmlMatch[1]}"`);

    const links = [...html.matchAll(/href="(https:\/\/[^"]+)"/g)]
      .map((v) => v[1])
      .filter((v) => v.includes('dl.snapcdn.app/get'));

    const type = html.includes('icon-dlvideo') ? 'video' : 'image';

    return {
      success: true,
      data: {
        type,
        media: type === 'video' ? [links[0]] : links
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Scraper 2: SaveInsta (Backup)
export async function igdlSaveInsta(url) {
  try {
    const apiUrl = 'https://v3.saveinsta.app/api/ajaxSearch';
    
    const response = await axios.post(
      apiUrl,
      new URLSearchParams({
        q: url,
        t: 'media',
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

    // Parse HTML to extract download links
    const html = data.data;
    const videoMatch = html.match(/href="([^"]+)"[^>]*download="video"/);
    const imageMatches = [...html.matchAll(/href="([^"]+)"[^>]*download="image"/g)];

    let type = 'image';
    let media = [];

    if (videoMatch && videoMatch[1]) {
      type = 'video';
      media = [videoMatch[1]];
    } else if (imageMatches.length > 0) {
      type = 'image';
      media = imageMatches.map(m => m[1]);
    } else {
      throw new Error('No media found');
    }

    return {
      success: true,
      data: {
        type,
        media
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}
