/* ==========================================================================
   Origin Group — Blog Listing & Blog Details Controller
   ========================================================================== */
(function () {
	'use strict';

	const articles = Array.isArray(window.ORIGIN_BLOG_DATA) ? window.ORIGIN_BLOG_DATA : [];
	const categories = Array.isArray(window.ORIGIN_BLOG_CATEGORIES)
		? window.ORIGIN_BLOG_CATEGORIES
		: ['All Articles'];

	function formatDate(iso) {
		if (!iso) return '';
		const d = new Date(iso + 'T00:00:00');
		if (isNaN(d.getTime())) return iso;
		return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
	}

	function escapeHtml(str) {
		return String(str || '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	function articleUrl(slug) {
		return '/blog-details.html?slug=' + encodeURIComponent(slug);
	}

	function buildCardHtml(article) {
		return `
			<a href="${articleUrl(article.slug)}" class="og-card">
				<div class="og-card-media">
					<img src="${escapeHtml(article.featuredImage)}" alt="${escapeHtml(article.featuredImageAlt || article.title)}" width="1200" height="750" loading="lazy">
				</div>
				<div class="og-card-body">
					<span class="og-cat-label">${escapeHtml(article.category)}</span>
					<h3 class="og-card-title">${escapeHtml(article.title)}</h3>
					<p class="og-card-excerpt">${escapeHtml(article.excerpt)}</p>
					<div class="og-card-footer">
						<span>${escapeHtml(formatDate(article.publishedDate))} &middot; ${escapeHtml(article.readingTime)}</span>
						<span class="og-read-more">Read <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
					</div>
				</div>
			</a>
		`;
	}

	/* ----------------------------------------------------------------------
	   LISTING PAGE (blogs.html)
	   ---------------------------------------------------------------------- */
	function initListingPage() {
		const catNav = document.getElementById('og-cat-nav');
		const searchInput = document.getElementById('og-blog-search');
		const searchClear = document.getElementById('og-search-clear');
		const featuredSection = document.getElementById('og-featured-section');
		const gridEl = document.getElementById('og-blog-grid');
		const countEl = document.getElementById('og-grid-count');
		const emptyState = document.getElementById('og-empty-state');
		const resetBtn = document.getElementById('og-reset-filters');
		const loadMoreWrap = document.getElementById('og-pagination-wrap');
		const loadMoreBtn = document.getElementById('og-load-more');
		const paginationInfo = document.getElementById('og-pagination-info');

		if (!gridEl) return;

		let activeCategory = 'All Articles';
		let searchQuery = '';
		const INITIAL_COUNT = 6;
		const LOAD_STEP = 3;
		let visibleCount = INITIAL_COUNT;

		const featuredArticle = articles.find(a => a.featured) || articles[0];

		function renderCategories() {
			if (!catNav) return;
			catNav.innerHTML = categories.map(cat => `
				<button type="button"
					class="og-cat-btn ${cat === activeCategory ? 'is-active' : ''}"
					data-category="${escapeHtml(cat)}"
					aria-pressed="${cat === activeCategory ? 'true' : 'false'}">
					${escapeHtml(cat)}
				</button>
			`).join('');
		}

		function renderFeatured() {
			if (!featuredSection || !featuredArticle) return;
			const showFeatured = activeCategory === 'All Articles' && !searchQuery.trim();
			featuredSection.style.display = showFeatured ? '' : 'none';
			if (!showFeatured) return;

			featuredSection.innerHTML = `
				<a href="${articleUrl(featuredArticle.slug)}" class="og-featured-card">
					<div class="og-featured-media">
						<img src="${escapeHtml(featuredArticle.featuredImage)}" alt="${escapeHtml(featuredArticle.featuredImageAlt || featuredArticle.title)}" width="1200" height="750" fetchpriority="high">
					</div>
					<div class="og-featured-content">
						<div class="og-featured-meta-top">
							<span class="og-cat-label">${escapeHtml(featuredArticle.category)}</span>
							<span class="og-featured-pill">Featured</span>
						</div>
						<h2 class="og-featured-title">${escapeHtml(featuredArticle.title)}</h2>
						<p class="og-featured-excerpt">${escapeHtml(featuredArticle.excerpt)}</p>
						<div class="og-meta-row">
							<span>${escapeHtml(formatDate(featuredArticle.publishedDate))}</span>
							<span class="og-meta-dot">&bull;</span>
							<span>${escapeHtml(featuredArticle.readingTime)}</span>
						</div>
						<span class="og-read-more">Read Article <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
					</div>
				</a>
			`;
		}

		function getFilteredArticles() {
			const q = searchQuery.trim().toLowerCase();
			const isDefaultView = activeCategory === 'All Articles' && !q;

			return articles.filter(a => {
				if (isDefaultView && featuredArticle && a.slug === featuredArticle.slug) {
					return false;
				}
				const catMatch = activeCategory === 'All Articles' || a.category === activeCategory;
				if (!catMatch) return false;
				if (!q) return true;
				const haystack = [
					a.title,
					a.excerpt,
					a.category,
					(a.tags || []).join(' ')
				].join(' ').toLowerCase();
				return haystack.includes(q);
			});
		}

		function renderGrid() {
			const filtered = getFilteredArticles();
			const slice = filtered.slice(0, visibleCount);

			if (countEl) {
				countEl.textContent = filtered.length === 1 ? '1 article' : filtered.length + ' articles';
			}

			if (filtered.length === 0) {
				gridEl.innerHTML = '';
				if (emptyState) emptyState.classList.add('is-visible');
				if (loadMoreWrap) loadMoreWrap.style.display = 'none';
				return;
			}

			if (emptyState) emptyState.classList.remove('is-visible');
			gridEl.innerHTML = slice.map(buildCardHtml).join('');

			if (loadMoreWrap && loadMoreBtn && paginationInfo) {
				if (filtered.length > slice.length) {
					loadMoreWrap.style.display = 'flex';
					paginationInfo.textContent = `Showing ${slice.length} of ${filtered.length} articles`;
				} else {
					loadMoreWrap.style.display = 'none';
				}
			}
		}

		function updateView() {
			renderCategories();
			renderFeatured();
			renderGrid();
		}

		if (catNav) {
			catNav.addEventListener('click', function (e) {
				const btn = e.target.closest('.og-cat-btn');
				if (!btn) return;
				activeCategory = btn.getAttribute('data-category') || 'All Articles';
				visibleCount = INITIAL_COUNT;
				updateView();
			});
		}

		if (searchInput) {
			searchInput.addEventListener('input', function () {
				searchQuery = searchInput.value;
				visibleCount = INITIAL_COUNT;
				if (searchClear) {
					searchClear.classList.toggle('is-visible', searchQuery.length > 0);
				}
				renderFeatured();
				renderGrid();
			});
		}

		if (searchClear) {
			searchClear.addEventListener('click', function () {
				searchQuery = '';
				searchInput.value = '';
				searchClear.classList.remove('is-visible');
				visibleCount = INITIAL_COUNT;
				updateView();
				searchInput.focus();
			});
		}

		if (resetBtn) {
			resetBtn.addEventListener('click', function () {
				activeCategory = 'All Articles';
				searchQuery = '';
				if (searchInput) searchInput.value = '';
				if (searchClear) searchClear.classList.remove('is-visible');
				visibleCount = INITIAL_COUNT;
				updateView();
			});
		}

		if (loadMoreBtn) {
			loadMoreBtn.addEventListener('click', function () {
				visibleCount += LOAD_STEP;
				renderGrid();
			});
		}

		updateView();
	}

	/* ----------------------------------------------------------------------
	   DETAILS PAGE (blog-details.html)
	   ---------------------------------------------------------------------- */
	function setMeta(selector, attr, value) {
		let el = document.querySelector(selector);
		if (!el) return;
		el.setAttribute(attr, value);
	}

	function injectStructuredData(article, canonicalUrl) {
		const blogPosting = {
			'@context': 'https://schema.org',
			'@type': 'BlogPosting',
			headline: article.title,
			description: article.seoDescription || article.excerpt,
			image: article.ogImage || article.featuredImage,
			datePublished: article.publishedDate,
			dateModified: article.updatedDate || article.publishedDate,
			author: {
				'@type': 'Organization',
				name: article.author || 'Origin Group'
			},
			publisher: {
				'@type': 'Organization',
				name: 'Origin Group',
				logo: {
					'@type': 'ImageObject',
					url: 'https://origingroup.agency/assets/img/logo/OG%20Logo%20B.png'
				}
			},
			mainEntityOfPage: {
				'@type': 'WebPage',
				'@id': canonicalUrl
			}
		};

		const breadcrumb = {
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://origingroup.agency/' },
				{ '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://origingroup.agency/blogs.html' },
				{ '@type': 'ListItem', position: 3, name: article.title, item: canonicalUrl }
			]
		};

		const scriptEl = document.getElementById('og-article-schema');
		if (scriptEl) {
			scriptEl.textContent = JSON.stringify([blogPosting, breadcrumb]);
		}
	}

	function initDetailsPage() {
		const proseEl = document.getElementById('og-article-prose');
		if (!proseEl) return;

		const params = new URLSearchParams(window.location.search);
		const slug = params.get('slug');
		const article = articles.find(a => a.slug === slug) || articles[0];
		if (!article) return;

		// SEO & Meta Updates
		const seoTitle = article.seoTitle || (article.title + ' | Origin Group');
		const seoDesc = article.seoDescription || article.excerpt;
		const canonicalUrl = 'https://origingroup.agency/blog-details.html?slug=' + encodeURIComponent(article.slug);

		document.title = seoTitle;
		setMeta('meta[name="title"]', 'content', seoTitle);
		setMeta('meta[name="description"]', 'content', seoDesc);
		setMeta('link[rel="canonical"]', 'href', canonicalUrl);
		setMeta('meta[property="og:title"]', 'content', seoTitle);
		setMeta('meta[property="og:description"]', 'content', seoDesc);
		setMeta('meta[property="og:url"]', 'content', canonicalUrl);
		setMeta('meta[property="og:image"]', 'content', article.ogImage || article.featuredImage);
		setMeta('meta[name="twitter:title"]', 'content', seoTitle);
		setMeta('meta[name="twitter:description"]', 'content', seoDesc);
		setMeta('meta[name="twitter:image"]', 'content', article.ogImage || article.featuredImage);
		injectStructuredData(article, canonicalUrl);

		// Populate Header & Hero
		const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
		setText('og-bc-category', article.category);
		setText('og-article-category', article.category);
		setText('og-article-title', article.title);
		setText('og-article-intro', article.excerpt);
		setText('og-article-author', article.author || 'Origin Editorial Team');
		setText('og-article-date', formatDate(article.publishedDate));
		setText('og-article-readtime', article.readingTime);

		const updatedWrap = document.getElementById('og-article-updated-wrap');
		if (updatedWrap) {
			if (article.updatedDate) {
				setText('og-article-updated', 'Updated ' + formatDate(article.updatedDate));
				updatedWrap.style.display = '';
			} else {
				updatedWrap.style.display = 'none';
			}
		}

		const heroImg = document.getElementById('og-article-hero-img');
		if (heroImg) {
			heroImg.src = article.featuredImage;
			heroImg.alt = article.featuredImageAlt || article.title;
		}

		// Populate Content
		proseEl.innerHTML = article.content;

		// Build Automatic Table of Contents (H2 & H3)
		const tocAside = document.getElementById('og-toc-aside');
		const tocList = document.getElementById('og-toc-list');
		const tocToggle = document.getElementById('og-toc-toggle');
		const tocBox = document.getElementById('og-toc-box');

		const headings = Array.from(proseEl.querySelectorAll('h2, h3'));
		if (tocList && headings.length > 0) {
			tocList.innerHTML = headings.map((h, i) => {
				const id = 'section-' + (i + 1) + '-' + h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
				h.id = id;
				const cls = h.tagName === 'H3' ? 'og-toc-h3' : 'og-toc-h2';
				return `<li class="${cls}"><a href="#${id}" data-toc-target="${id}">${escapeHtml(h.textContent)}</a></li>`;
			}).join('');

			// Smooth scroll on TOC click
			tocList.addEventListener('click', function (e) {
				const link = e.target.closest('a[data-toc-target]');
				if (!link) return;
				e.preventDefault();
				const target = document.getElementById(link.getAttribute('data-toc-target'));
				if (target) {
					target.scrollIntoView({ behavior: 'smooth', block: 'start' });
				}
				if (tocBox && window.innerWidth <= 1024) {
					tocBox.classList.remove('is-open');
					if (tocToggle) tocToggle.setAttribute('aria-expanded', 'false');
				}
			});

			// Highlight active section
			if ('IntersectionObserver' in window) {
				const tocLinks = Array.from(tocList.querySelectorAll('a'));
				const observer = new IntersectionObserver(entries => {
					entries.forEach(entry => {
						if (entry.isIntersecting) {
							tocLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('data-toc-target') === entry.target.id));
						}
					});
				}, { rootMargin: '-18% 0px -70% 0px', threshold: 0 });
				headings.forEach(h => observer.observe(h));
			}
		} else if (tocAside) {
			tocAside.style.display = 'none';
		}

		if (tocToggle && tocBox) {
			tocToggle.addEventListener('click', function () {
				const open = tocBox.classList.toggle('is-open');
				tocToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
			});
		}

		// Tags
		const tagsEl = document.getElementById('og-tags-list');
		if (tagsEl && Array.isArray(article.tags)) {
			tagsEl.innerHTML = article.tags.map(t => `<span class="og-tag-pill">#${escapeHtml(t)}</span>`).join('');
		}

		// Social Sharing
		const shareUrl = encodeURIComponent(window.location.href);
		const shareTitle = encodeURIComponent(article.title);
		const liBtn = document.getElementById('og-share-linkedin');
		const waBtn = document.getElementById('og-share-whatsapp');
		const xBtn = document.getElementById('og-share-x');
		const copyBtn = document.getElementById('og-share-copy');
		const copyFeedback = document.getElementById('og-copy-feedback');

		if (liBtn) liBtn.href = `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`;
		if (waBtn) waBtn.href = `https://wa.me/?text=${shareTitle}%20${shareUrl}`;
		if (xBtn) xBtn.href = `https://twitter.com/intent/tweet?text=${shareTitle}&url=${shareUrl}`;

		if (copyBtn) {
			copyBtn.addEventListener('click', async function () {
				try {
					await navigator.clipboard.writeText(window.location.href);
					if (copyFeedback) copyFeedback.textContent = 'Link copied!';
				} catch {
					if (copyFeedback) copyFeedback.textContent = 'Copied URL';
				}
				setTimeout(() => { if (copyFeedback) copyFeedback.textContent = ''; }, 2500);
			});
		}

		// Author Box
		const authorImg = document.getElementById('og-author-avatar');
		if (authorImg) {
			authorImg.src = article.authorAvatar || '/assets/img/blog/avatar.png';
			authorImg.alt = article.author || 'Origin Editorial Team';
		}
		setText('og-author-name', article.author || 'Origin Editorial Team');
		setText('og-author-role', article.authorRole || 'Origin Group');
		setText('og-author-bio', article.authorBio || '');

		// Related Articles ("Keep Exploring") — dynamic selection by shared category/tags
		const relatedGrid = document.getElementById('og-related-grid');
		if (relatedGrid) {
			const articleTags = new Set((article.tags || []).map(t => t.toLowerCase()));
			const scored = articles
				.filter(a => a.slug !== article.slug)
				.map(a => {
					let score = a.category === article.category ? 3 : 0;
					(a.tags || []).forEach(t => { if (articleTags.has(t.toLowerCase())) score += 1; });
					return { article: a, score };
				})
				.sort((a, b) => b.score - a.score)
				.slice(0, 3)
				.map(item => item.article);

			relatedGrid.innerHTML = scored.map(rel => `
				<a href="${articleUrl(rel.slug)}" class="og-card">
					<div class="og-card-media">
						<img src="${escapeHtml(rel.featuredImage)}" alt="${escapeHtml(rel.featuredImageAlt || rel.title)}" width="1200" height="750" loading="lazy">
					</div>
					<div class="og-card-body">
						<span class="og-cat-label">${escapeHtml(rel.category)}</span>
						<h3 class="og-card-title">${escapeHtml(rel.title)}</h3>
						<div class="og-card-footer">
							<span>${escapeHtml(formatDate(rel.publishedDate))}</span>
							<span class="og-read-more">Read Article <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
						</div>
					</div>
				</a>
			`).join('');
		}
	}

	document.addEventListener('DOMContentLoaded', function () {
		initListingPage();
		initDetailsPage();
	});
})();
