const express = require('express');
const cors = require('cors');
const puppeteer = require('puppeteer');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

let cachedData = null;
let lastFetch = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Serve the frontend HTML
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Elon Musk Tweet Counter</title>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
  <div id="root"></div>

  <script type="text/babel">
    const { useState, useEffect } = React;

    function TweetCounter() {
      const [stats, setStats] = useState({
        today: 0,
        thisWeek: 0,
        total: 0,
        lastUpdate: null
      });
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState(null);
      const [firstLoad, setFirstLoad] = useState(true);

      const fetchTweets = async () => {
        setLoading(true);
        setError(null);

        try {
          const response = await fetch('/api/tweets');
          
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || \`Server error: \${response.status}\`);
          }

          const data = await response.json();
          
          if (data.stats) {
            setStats({
              today: data.stats.today,
              thisWeek: data.stats.thisWeek,
              total: data.stats.total,
              lastUpdate: new Date()
            });
          } else {
            throw new Error('Invalid response format');
          }
          
          setFirstLoad(false);
        } catch (err) {
          console.error('Fetch error:', err);
          setError(err.message);
        } finally {
          setLoading(false);
        }
      };

      useEffect(() => {
        fetchTweets();
        const interval = setInterval(fetchTweets, 300000);
        return () => clearInterval(interval);
      }, []);

      return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <div className="flex items-center justify-center mb-4">
                <svg className="w-16 h-16 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
              </div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                Elon Musk Tweet Counter
              </h1>
              <p className="text-gray-600">Real-time tweet tracking</p>
              <div className="mt-2 inline-block bg-green-100 text-green-800 text-sm px-4 py-2 rounded-full">
                ✓ No API Token Required
              </div>
            </div>

            {firstLoad && loading && (
              <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg mb-6">
                <p className="font-semibold">First load takes 10-15 seconds...</p>
                <p className="text-sm">Scraping Twitter data. Please wait.</p>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                <p className="font-semibold">Error:</p>
                <p>{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-2xl shadow-lg p-6 transform hover:scale-105 transition-transform">
                <div className="flex items-center justify-between mb-4">
                  <svg className="w-10 h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-500">TODAY</span>
                </div>
                <div className="text-5xl font-bold text-gray-800 mb-2">
                  {loading && firstLoad ? '...' : stats.today}
                </div>
                <p className="text-gray-600">Tweets today</p>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 transform hover:scale-105 transition-transform">
                <div className="flex items-center justify-between mb-4">
                  <svg className="w-10 h-10 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-500">THIS WEEK</span>
                </div>
                <div className="text-5xl font-bold text-gray-800 mb-2">
                  {loading && firstLoad ? '...' : stats.thisWeek}
                </div>
                <p className="text-gray-600">Tweets this week</p>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 transform hover:scale-105 transition-transform">
                <div className="flex items-center justify-between mb-4">
                  <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                  <span className="text-sm font-medium text-gray-500">SCRAPED</span>
                </div>
                <div className="text-5xl font-bold text-gray-800 mb-2">
                  {loading && firstLoad ? '...' : stats.total}
                </div>
                <p className="text-gray-600">Recent tweets</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600">
                    Last updated: {stats.lastUpdate ? stats.lastUpdate.toLocaleTimeString() : 'Never'}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">Auto-updates every 5 minutes</p>
                </div>
                <button
                  onClick={fetchTweets}
                  disabled={loading}
                  className="flex items-center gap-2 bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50"
                >
                  <svg className={\`w-5 h-5 \${loading ? 'animate-spin' : ''}\`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {loading ? 'Scraping...' : 'Refresh'}
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    ReactDOM.render(<TweetCounter />, document.getElementById('root'));
  </script>
</body>
</html>
  `);
});

// Function to scrape tweets
async function scrapeTweets() {
  let browser;
  try {
    console.log('Starting browser...');
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920,1080'
      ]
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    console.log('Navigating to Twitter...');
    let url = 'https://x.com/elonmusk';
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    } catch (e) {
      console.log('x.com failed, trying twitter.com...');
      url = 'https://twitter.com/elonmusk';
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    }

    console.log('Page loaded, waiting for content...');
    await new Promise(resolve => setTimeout(resolve, 5000));

    console.log('Scrolling to load tweets...');
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => window.scrollBy(0, 800));
      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    const tweets = await page.evaluate(() => {
      const results = [];
      const selectors = ['article[data-testid="tweet"]', 'article', '[data-testid="tweet"]'];
      
      let tweetElements = null;
      for (const selector of selectors) {
        tweetElements = document.querySelectorAll(selector);
        if (tweetElements.length > 0) break;
      }
      
      if (!tweetElements || tweetElements.length === 0) return results;
      
      tweetElements.forEach((tweet, index) => {
        try {
          const timeElement = tweet.querySelector('time');
          if (timeElement) {
            const datetime = timeElement.getAttribute('datetime');
            const textElement = tweet.querySelector('[data-testid="tweetText"]') || tweet.querySelector('[lang]');
            const text = textElement ? textElement.innerText : '';
            
            results.push({ created_at: datetime, text: text, index: index });
          }
        } catch (e) {
          console.error('Error parsing tweet:', e);
        }
      });
      
      return results;
    });

    console.log(\`Successfully scraped \${tweets.length} tweets\`);
    if (tweets.length === 0) throw new Error('No tweets found');
    return tweets;

  } catch (error) {
    console.error('Scraping error:', error.message);
    throw error;
  } finally {
    if (browser) await browser.close();
  }
}

// API endpoint
app.get('/api/tweets', async (req, res) => {
  try {
    const now = Date.now();
    if (cachedData && lastFetch && (now - lastFetch < CACHE_DURATION)) {
      console.log('Returning cached data');
      return res.json(cachedData);
    }

    console.log('Fetching fresh data...');
    const tweets = await scrapeTweets();

    if (!tweets || tweets.length === 0) {
      return res.status(500).json({ error: 'No tweets found' });
    }

    const now_date = new Date();
    const todayStart = new Date(now_date.getFullYear(), now_date.getMonth(), now_date.getDate());
    const weekStart = new Date(now_date);
    weekStart.setDate(weekStart.getDate() - 7);

    const todayCount = tweets.filter(tweet => new Date(tweet.created_at) >= todayStart).length;
    const weekCount = tweets.filter(tweet => new Date(tweet.created_at) >= weekStart).length;

    const responseData = {
      data: tweets,
      stats: { today: todayCount, thisWeek: weekCount, total: tweets.length },
      meta: { result_count: tweets.length, cached: false, timestamp: new Date().toISOString() }
    };

    cachedData = responseData;
    lastFetch = now;

    console.log(\`✓ Success: \${tweets.length} tweets (Today: \${todayCount}, Week: \${weekCount})\`);
    res.json(responseData);

  } catch (error) {
    console.error('Server Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch tweets', details: error.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});