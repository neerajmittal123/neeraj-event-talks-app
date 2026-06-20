// App State
let releaseNotes = [];
let filteredNotes = [];
let searchTerm = "";
let selectedCategory = "all";

// DOM Elements
const btnRefresh = document.getElementById("btn-refresh");
const btnRetry = document.getElementById("btn-retry");
const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");
const categoryFilters = document.getElementById("category-filters");
const notesCounter = document.getElementById("notes-counter");
const gridContainer = document.getElementById("release-notes-grid");
const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const errorMessage = document.getElementById("error-message");
const emptyState = document.getElementById("empty-state");

// Tweet Modal Elements
const tweetModal = document.getElementById("tweet-modal");
const btnModalCancel = document.getElementById("btn-modal-cancel");
const btnModalTweet = document.getElementById("btn-modal-tweet");
const modalClose = document.getElementById("modal-close");
const tweetTextarea = document.getElementById("tweet-textarea");
const charProgressRing = document.getElementById("char-progress-ring");
const charCountText = document.getElementById("char-count-text");

// Category Mapping for UI and colors
const CATEGORY_MAP = {
    'feature': 'feature',
    'announcement': 'announcement',
    'issue': 'issue',
    'deprecation': 'deprecation',
    'preview': 'announcement',
    'bug': 'issue',
    'fixed': 'issue',
    'changed': 'announcement'
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh buttons
    btnRefresh.addEventListener("click", fetchReleaseNotes);
    btnRetry.addEventListener("click", fetchReleaseNotes);

    // Search input
    searchInput.addEventListener("input", handleSearch);
    searchClear.addEventListener("click", () => {
        searchInput.value = "";
        searchClear.style.display = "none";
        handleSearch();
    });

    // Category pills filtering
    categoryFilters.addEventListener("click", (e) => {
        const pill = e.target.closest(".filter-pill");
        if (!pill) return;

        // Update active class
        document.querySelectorAll(".filter-pill").forEach(p => p.classList.remove("active"));
        pill.classList.add("active");

        selectedCategory = pill.dataset.category;
        applyFilters();
    });

    // Tweet Composer Modal Events
    modalClose.addEventListener("click", closeTweetModal);
    btnModalCancel.addEventListener("click", closeTweetModal);
    tweetTextarea.addEventListener("input", updateTweetCharCount);
    btnModalTweet.addEventListener("click", submitTweet);

    // Close modal when clicking outside the card
    tweetModal.addEventListener("click", (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Escape key closes modal
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && tweetModal.style.display === "flex") {
            closeTweetModal();
        }
    });
}

// Fetch Release Notes from backend API
async function fetchReleaseNotes() {
    showLoading(true);
    showError(false);

    try {
        const response = await fetch("/api/release-notes");
        const data = await response.json();

        if (data.success && Array.isArray(data.entries)) {
            processReleaseNotes(data.entries);
            applyFilters();
        } else {
            throw new Error(data.error || "Failed to load release notes data.");
        }
    } catch (err) {
        console.error(err);
        errorMessage.textContent = err.message || "Could not fetch release notes. Please check the network connection.";
        showError(true);
    } finally {
        showLoading(false);
    }
}

// Process and split entry items by subcategories
function processReleaseNotes(entries) {
    releaseNotes = [];

    entries.forEach(entry => {
        const subNotes = parseEntryContent(entry);
        releaseNotes.push(...subNotes);
    });
}

// Parse entry HTML into separate sub-update notes
function parseEntryContent(entry) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(entry.content, 'text/html');
    const children = Array.from(doc.body.childNodes);
    
    const items = [];
    let currentCategory = 'announcement'; // default
    let currentHTML = '';
    
    children.forEach(child => {
        if (child.nodeType === Node.ELEMENT_NODE && child.tagName.toLowerCase() === 'h3') {
            // Save previous section if it has content
            if (currentHTML.trim() !== '') {
                items.push({
                    date: entry.title,
                    category: currentCategory.trim(),
                    contentHtml: currentHTML,
                    link: entry.link
                });
            }
            currentCategory = child.textContent.trim().toLowerCase();
            currentHTML = '';
        } else {
            // Accumulate HTML
            if (child.nodeType === Node.ELEMENT_NODE) {
                currentHTML += child.outerHTML;
            } else if (child.nodeType === Node.TEXT_NODE) {
                currentHTML += child.textContent;
            }
        }
    });
    
    // Save last section
    if (currentHTML.trim() !== '') {
        items.push({
            date: entry.title,
            category: currentCategory.trim(),
            contentHtml: currentHTML,
            link: entry.link
        });
    }
    
    // Fallback if no <h3> titles were present
    if (items.length === 0 && entry.content.trim() !== '') {
        items.push({
            date: entry.title,
            category: 'announcement',
            contentHtml: entry.content,
            link: entry.link
        });
    }
    
    return items;
}

// Handle Search Event
function handleSearch() {
    searchTerm = searchInput.value.trim().toLowerCase();
    searchClear.style.display = searchTerm.length > 0 ? "block" : "none";
    applyFilters();
}

// Apply Search and Category Filters to state
function applyFilters() {
    filteredNotes = releaseNotes.filter(note => {
        // Match Category
        const noteCatMapped = CATEGORY_MAP[note.category.toLowerCase()] || 'announcement';
        const matchesCategory = (selectedCategory === "all" || noteCatMapped === selectedCategory);
        
        // Match Search Query
        let matchesSearch = true;
        if (searchTerm) {
            // Parse plain text content of the note for searching
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = note.contentHtml;
            const plainText = tempDiv.textContent.toLowerCase();
            
            matchesSearch = (
                note.date.toLowerCase().includes(searchTerm) ||
                note.category.toLowerCase().includes(searchTerm) ||
                plainText.includes(searchTerm)
            );
        }

        return matchesCategory && matchesSearch;
    });

    renderGrid();
}

// Render the grid of cards
function renderGrid() {
    gridContainer.innerHTML = "";
    
    if (filteredNotes.length === 0) {
        gridContainer.style.display = "none";
        emptyState.style.display = "flex";
        notesCounter.textContent = "Showing 0 updates";
        return;
    }

    emptyState.style.display = "none";
    gridContainer.style.display = "grid";
    
    filteredNotes.forEach(note => {
        const mappedCat = CATEGORY_MAP[note.category.toLowerCase()] || 'announcement';
        const cardClass = `card card-${mappedCat}`;
        const badgeClass = `badge badge-${mappedCat}`;
        
        // Build card HTML
        const card = document.createElement("div");
        card.className = cardClass;
        
        // Setup card HTML structure
        card.innerHTML = `
            <div>
                <div class="card-header">
                    <span class="${badgeClass}">${note.category}</span>
                    <span class="card-date">${note.date}</span>
                </div>
                <div class="card-body">
                    ${note.contentHtml}
                </div>
            </div>
            <div class="card-actions">
                <a href="${note.link}" target="_blank" class="link-original">
                    <span>View original</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                </a>
                <button class="btn-tweet-action" title="Tweet about this update">
                    <svg viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    <span>Tweet</span>
                </button>
        `;
        
        // Bind tweet button specifically for this note
        const tweetBtn = card.querySelector(".btn-tweet-action");
        tweetBtn.addEventListener("click", () => openTweetModal(note));
        
        gridContainer.appendChild(card);
    });

    notesCounter.textContent = `Showing ${filteredNotes.length} update${filteredNotes.length === 1 ? '' : 's'}`;
}

// Show/Hide Loading animation spinner state
function showLoading(isLoading) {
    if (isLoading) {
        loadingState.style.display = "flex";
        gridContainer.style.display = "none";
        emptyState.style.display = "none";
        btnRefresh.querySelector(".icon-refresh").classList.add("spinning");
        btnRefresh.disabled = true;
    } else {
        loadingState.style.display = "none";
        btnRefresh.querySelector(".icon-refresh").classList.remove("spinning");
        btnRefresh.disabled = false;
    }
}

// Show/Hide Error screen state
function showError(hasError) {
    errorState.style.display = hasError ? "flex" : "none";
}

// Open Tweet Composer Modal
function openTweetModal(note) {
    // Create clean plain text description from HTML
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = note.contentHtml;
    
    // Clean up lists to make them look good in text
    const listItems = tempDiv.querySelectorAll("li");
    listItems.forEach(li => {
        li.textContent = `• ${li.textContent}\n`;
    });
    
    let plainText = tempDiv.textContent.trim();
    
    // Replace multiple spaces/newlines with cleaner format
    plainText = plainText.replace(/\n\s*\n/g, '\n').replace(/ +/g, ' ');
    
    // Construct pre-populated text: "BigQuery [Category] ([Date]): [Summary] [URL] #BigQuery"
    const prefix = `BigQuery ${note.category} (${note.date}):\n`;
    const hashtags = `\n#GoogleCloud #BigQuery`;
    const link = `\nLink: ${note.link}`;
    
    // Maximum characters allowed for description
    const totalOverhead = prefix.length + hashtags.length + link.length;
    const maxDescLength = 280 - totalOverhead - 4; // 4 chars buffer or ellipses
    
    let description = plainText;
    if (description.length > maxDescLength) {
        description = description.substring(0, maxDescLength) + "...";
    }
    
    const tweetText = `${prefix}${description}${link}${hashtags}`;
    
    tweetTextarea.value = tweetText;
    updateTweetCharCount();
    
    tweetModal.style.display = "flex";
    tweetTextarea.focus();
}

// Close Tweet Composer Modal
function closeTweetModal() {
    tweetModal.style.display = "none";
}

// Update character ring progress and counter text
function updateTweetCharCount() {
    const currentLength = tweetTextarea.value.length;
    const maxChars = 280;
    const remaining = maxChars - currentLength;
    
    charCountText.textContent = remaining;
    
    // Handle circle ring animation SVG
    const radius = 10;
    const circumference = 2 * Math.PI * radius; // ~62.83
    
    let progress = Math.min(currentLength / maxChars, 1);
    let offset = circumference - (progress * circumference);
    
    charProgressRing.style.strokeDashoffset = offset;
    
    // Color thresholds
    charProgressRing.className.baseVal = "char-ring-progress";
    if (remaining <= 0) {
        charProgressRing.classList.add("danger");
        charCountText.style.color = "var(--color-issue)";
        btnModalTweet.disabled = true;
        btnModalTweet.style.opacity = 0.5;
    } else if (remaining <= 40) {
        charProgressRing.classList.add("warning");
        charCountText.style.color = "var(--color-deprecation)";
        btnModalTweet.disabled = false;
        btnModalTweet.style.opacity = 1;
    } else {
        charCountText.style.color = "var(--text-muted)";
        btnModalTweet.disabled = false;
        btnModalTweet.style.opacity = 1;
    }
}

// Submit and dispatch tweet to X Web Intent
function submitTweet() {
    const text = tweetTextarea.value.trim();
    if (text.length > 280) return;
    
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank');
    closeTweetModal();
}
