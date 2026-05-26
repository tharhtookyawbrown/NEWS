// ==========================================
// CONFIGURATION: NEWSAPI.ORG CONFIGURATION
// ==========================================
const API_KEY = "590620a0374245b1829888f91f9d0879";
const BASE_URL = "https://newsapi.org/v2/top-headlines";

let newsArticles = [];
let activeArticleIndex = 0;
let activeTab = 'translate'; 

// Filter States
let activeCategory = 'all';
let searchQuery = '';

// DOM Elements
const feedListEl = document.getElementById('feedList');
const articleTitleEl = document.getElementById('articleTitle');
const articleJapaneseEl = document.getElementById('articleJapanese');
const aiContentTextEl = document.getElementById('aiContentText');
const utilityButtons = document.querySelectorAll('.util-btn');
const navItems = document.querySelectorAll('.nav-item');
const searchInput = document.getElementById('searchInput');

/**
 * Maps NewsAPI categories into your 3 custom layout tabs
 */
function mapCategoryToLayout(newsApiCategory) {
    if (newsApiCategory === 'sports') return 'sports';
    if (newsApiCategory === 'science' || newsApiCategory === 'technology') return 'education';
    return 'society'; // Fallback mapping defaults for general/business/politics
}

/**
 * Fetches real headlines using your private API access key
 */
async function fetchNews() {
    try {
        feedListEl.innerHTML = `<div style="padding: 16px; color: var(--text-muted); font-size: 0.85rem;">Loading live NewsAPI wire...</div>`;
        
        // Fetch Japanese headlines (country=jp) to fit your reading tracker app profile
        const targetUrl = `${BASE_URL}?country=jp&pageSize=40&apiKey=${API_KEY}`;
        
        const response = await fetch(targetUrl);
        if (!response.ok) throw new Error(`API Connection issues. Status: ${response.status}`);
        
        const data = await response.json();
        
        if (data.status === 'ok' && data.articles.length > 0) {
            // NewsAPI filters out deleted content using "[Removed]" placeholders occasionally
            const validArticles = data.articles.filter(item => item.title && item.title !== "[Removed]");

            newsArticles = validArticles.map((item, index) => {
                const rawDate = new Date(item.publishedAt);
                const localDateStr = rawDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                const localTimeStr = rawDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

                // Generate dynamic fallback layout targets based on returned payload structure
                const assignedCategory = mapCategoryToLayout(item.category || 'general');

                return {
                    id: index,
                    date: `${localDateStr}, ${localTimeStr}`,
                    title: item.title.split(' - ')[0], // Cleans up source tags appended to text titles
                    japanese: item.description || item.content || "本文の詳細は元の配信元リンク、または公式ニュースソースのテキストデータを確認してください。",
                    category: assignedCategory,
                    aiContent: {
                        simplify: `【やさしい日本語】\nカテゴリー分類: ${assignedCategory.toUpperCase()}\n${item.title.split(' - ')[0]}`,
                        summary: `・ソース元: ${item.source.name || 'News API Wire'}\n・配信日: ${rawDate.toLocaleString()}\n・概要詳細データウィンドウを参照中。`,
                        translate: `[Live Translation Mode]: Successfully requested live text blocks via your custom NewsAPI key token structure. Ready for AI integrations!`,
                        furigana: item.title
                    }
                };
            });

            activeArticleIndex = 0;
            renderFilteredContent();
        } else {
            feedListEl.innerHTML = `<div style="padding: 16px; color: var(--text-muted); font-size: 0.85rem;">No updates returned from endpoint.</div>`;
        }
    } catch (error) {
        console.error("Failed handling API return pipeline:", error);
        feedListEl.innerHTML = `<div style="padding: 16px; color: #e07a5f; font-size: 0.85rem;">Error tracking feed. Ensure you are running on localhost environment!</div>`;
    }
}

/**
 * Filter computation logic matching category selectors and search input rulesets
 */
function getFilteredArticles() {
    return newsArticles.filter(article => {
        const matchesCategory = (activeCategory === 'all' || article.category === activeCategory);
        
        const searchTarget = (article.title + article.japanese).toLowerCase();
        const matchesSearch = searchTarget.includes(searchQuery.toLowerCase());
        
        return matchesCategory && matchesSearch;
    });
}

function renderFilteredContent() {
    const filtered = getFilteredArticles();
    feedListEl.innerHTML = "";

    if (filtered.length === 0) {
        feedListEl.innerHTML = `<div style="padding: 16px; color: var(--text-muted); font-size: 0.85rem;">No matches found for your active parameters.</div>`;
        articleTitleEl.textContent = "No context data loaded";
        articleJapaneseEl.textContent = "Try shifting filters or keyword entries.";
        aiContentTextEl.textContent = "";
        return;
    }

    if (activeArticleIndex >= filtered.length) {
        activeArticleIndex = 0;
    }

    filtered.forEach((item, index) => {
        const itemEl = document.createElement('div');
        itemEl.className = `feed-item ${index === activeArticleIndex ? 'active' : ''}`;
        itemEl.innerHTML = `
            <div style="display:flex; justify-content: space-between; align-items:center; margin-bottom:6px;">
                <span class="feed-date">${item.date}</span>
                <span style="font-size:0.6rem; font-weight:bold; background:#e5e2d9; padding:2px 6px; border-radius:4px; text-transform:uppercase;">${item.category}</span>
            </div>
            <div class="feed-headline">${item.title}</div>
        `;
        
        itemEl.addEventListener('click', () => {
            activeArticleIndex = index;
            renderArticle(filtered[index]);
            renderFilteredContent(); 
        });
        feedListEl.appendChild(itemEl);
    });

    renderArticle(filtered[activeArticleIndex]);
}

function renderArticle(currentArticle) {
    if (!currentArticle) return;
    
    articleTitleEl.textContent = currentArticle.title;
    articleJapaneseEl.textContent = currentArticle.japanese;
    
    const badgeEl = document.querySelector('.category-badge');
    if (badgeEl) {
        badgeEl.textContent = currentArticle.category.toUpperCase();
    }
    
    aiContentTextEl.style.whiteSpace = "pre-line";
    if (currentArticle.aiContent && currentArticle.aiContent[activeTab]) {
        aiContentTextEl.textContent = currentArticle.aiContent[activeTab];
    }
}

// ==========================================
// SEARCH BAR & INTERACTION HANDLERS
// ==========================================
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    activeArticleIndex = 0; 
    renderFilteredContent();
});

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        activeCategory = item.getAttribute('data-category');
        activeArticleIndex = 0; 
        renderFilteredContent();
    });
});

utilityButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        utilityButtons.forEach(b => b.classList.remove('active'));
        const clickedBtn = e.currentTarget;
        clickedBtn.classList.add('active');
        activeTab = clickedBtn.getAttribute('data-tab');
        
        const filtered = getFilteredArticles();
        if (filtered.length > 0) {
            renderArticle(filtered[activeArticleIndex]);
        }
    });
});

document.addEventListener("DOMContentLoaded", () => {
    fetchNews();
});