/**
 * TikTok Scrapers Collection
 * Multiple scrapers for fallback system
 */

import axios from 'axios';

// Scraper 1: Siputzx API (Primary)
export async function ttdlSiputzx(url) {
  try {
    const apiUrl = `https://api.siputzx.my.id/api/d/tiktok/v2?url=${encodeURIComponent(url)}`;
    
    const response = await axios.get(apiUrl, {
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    const data = response.data;
    
    if (!data.status || !data.data) {
      throw new Error('Invalid API response');
    }
    
    const videoData = data.data;
    const videoUrl = videoData.no_watermark_link_hd || videoData.no_watermark_link;
    
    if (!videoUrl) {
      throw new Error('Video URL not found');
    }
    
    return {
      success: true,
      data: {
        videoUrl,
        title: videoData.title || 'TikTok Video',
        author: videoData.author_nickname || videoData.author_unique_id || 'Unknown',
        username: videoData.author_unique_id || 'unknown',
        playCount: videoData.play_count || '0',
        likeCount: videoData.like_count || '0',
        commentCount: videoData.comment_count || '0',
        shareCount: videoData.share_count || '0',
        thumbnail: videoData.cover || null
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Scraper 2: Tikwm API (Backup)
export async function ttdlTikwm(url) {
  try {
    const apiUrl = 'https://www.tikwm.com/api/';
    
    const response = await axios.post(apiUrl, {
      url: url,
      count: 12,
      cursor: 0,
      web: 1,
      hd: 1
    }, {
      timeout: 30000,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    const data = response.data;
    
    if (data.code !== 0 || !data.data) {
      throw new Error('Invalid API response');
    }
    
    const videoData = data.data;
    
    // Prioritas: hdplay > play
    const videoUrl = videoData.hdplay || videoData.play;
    
    if (!videoUrl) {
      throw new Error('Video URL not found');
    }
    
    return {
      success: true,
      data: {
        videoUrl: 'https://www.tikwm.com' + videoUrl,
        title: videoData.title || 'TikTok Video',
        author: videoData.author?.nickname || videoData.author?.unique_id || 'Unknown',
        username: videoData.author?.unique_id || 'unknown',
        playCount: videoData.play_count?.toString() || '0',
        likeCount: videoData.digg_count?.toString() || '0',
        commentCount: videoData.comment_count?.toString() || '0',
        shareCount: videoData.share_count?.toString() || '0',
        thumbnail: videoData.cover || videoData.origin_cover || null
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Scraper 3: MusicalDown API (Backup 2)
export async function ttdlMusicalDown(url) {
  try {
    // Step 1: Get token
    const tokenResponse = await axios.post('https://musicaldown.com/id/download', 
      new URLSearchParams({ url }).toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 30000
      }
    );
    
    const html = tokenResponse.data;
    
    // Extract video URL from HTML
    const videoMatch = html.match(/href="([^"]+)">Download Video/);
    
    if (!videoMatch || !videoMatch[1]) {
      throw new Error('Video URL not found in response');
    }
    
    const videoUrl = videoMatch[1];
    
    // Extract title
    const titleMatch = html.match(/<h2[^>]*>([^<]+)<\/h2>/);
    const title = titleMatch ? titleMatch[1].trim() : 'TikTok Video';
    
    return {
      success: true,
      data: {
        videoUrl,
        title,
        author: 'Unknown',
        username: 'unknown',
        playCount: '0',
        likeCount: '0',
        commentCount: '0',
        shareCount: '0',
        thumbnail: null
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}
