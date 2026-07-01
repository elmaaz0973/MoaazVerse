(function(){
  "use strict";

  /* =========================================================
     CONFIG
     ربط الموقع بجوجل شيت:
     1) اعمل Google Sheet وحط في الصف الأول (العناوين) بالظبط:
        id | title | author | category | description | coverUrl | pdfUrl
     2) File > Share > Publish to web > اختر الشيت > CSV > Publish
     3) انسخ الرابط اللي هيطلعلك والصقه هنا مكان "" تحت
  ========================================================= */
  const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRTJAgauIHKt6WK4bf_JRm5NDWxpftY9gH_bdb1isSEoj4qSisxWjydCHpIGJPmyl1PFrW5d5aqx9dJ/pub?gid=0&single=true&output=csv";

  /* =========================================================
     ربط زر "إضافة كتاب" بـ Google Apps Script:
     1) افتح جوجل شيت المكتبة نفسه > Extensions > Apps Script
     2) الصق كود Code.gs المرفق مع الملفات، واحفظ
     3) Deploy > New deployment > Web app
        Execute as: Me | Who has access: Anyone
     4) وافق على الصلاحيات، وانسخ رابط الـ Web app هنا تحت
  ========================================================= */
  const ADD_BOOK_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzakjAQbFm4FqbRNayP2XEyqIUyyp_BmtIz6GuHhvIZDCZKzqYVKQtJ5zKpl9tGWZy9Gg/exec";

  const BOOKS_PER_PAGE = 12;

  /* =========================================================
     MOCK DATA (fallback)
  ========================================================= */
  const mockBooks = [
    { id:1,  title:"مدخل إلى الليبرالية الكلاسيكية", author:"إيمون باتلر", category:"فلسفة", description:"مدخل مبسّط لأفكار الليبرالية الكلاسيكية ومبادئها الأساسية في الحرية الفردية والدولة والاقتصاد.", coverUrl:"images/1.png", pdfUrl:"#" },
    { id:2,  title:"أخلاقيات الرأسمالية", author:"توم جي بالمر", category:"اقتصاد", description:"دراسة في الأسس الأخلاقية للنظام الرأسمالي، ودحض للمفاهيم الشائعة الخاطئة حوله.", coverUrl:"images/2.png", pdfUrl:"#" },
    { id:3,  title:"فاتتني صلاة !!", author:"إسلام جمال", category:"دين", description:"لماذا يحافظ البعض على الصلاة بينما يتركها الكثير؟ تعرّف على أسرار هؤلاء الذين قلما فاتتهم صلاة.", coverUrl:"images/3.png", pdfUrl:"#" },
    { id:4,  title:"التنوير الآن", author:"ستيفن بينكر", category:"فلسفة", description:"دفاعًا عن العقل والعلم والنزعة الإنسانية والتقدم، في مواجهة التشاؤم السائد حول مستقبل البشرية.", coverUrl:"images/4.png", pdfUrl:"#" },
    { id:5,  title:"إعادة فتح العقول", author:"مصطفى أكيول", category:"فلسفة", description:"دعوة إلى العقل والحرية والتسامح، من مؤلف كتاب (إسلام بلا تطرف).", coverUrl:"images/5.png", pdfUrl:"#" },
    { id:6,  title:"أعظم قصة رويت على الإطلاق – حتى الآن", author:"لورنس كراوس", category:"علوم", description:"لماذا نحن هنا؟ رحلة علمية في أصل الكون ونشأة الحياة والوجود الإنساني.", coverUrl:"images/6.png", pdfUrl:"#" },
    { id:7,  title:"مقدمة إلى مدارس الفكر الاقتصادي", author:"إيمون باتلر", category:"اقتصاد", description:"عرض موجز لأهم مدارس الفكر الاقتصادي وتطورها عبر التاريخ.", coverUrl:"images/7.png", pdfUrl:"#" },
    { id:8,  title:"الفقر والحرية: نماذج حول العالم", author:"مات وارنر", category:"اقتصاد", description:"إشراف وتقديم د. أحلام قفص، دراسة لنماذج من حول العالم في العلاقة بين الفقر والحرية الاقتصادية.", coverUrl:"images/8.png", pdfUrl:"#" },
    { id:9,  title:"مقدمة إلى التفاوت الاقتصادي", author:"إيمون باتلر", category:"اقتصاد", description:"مدخل لفهم أسباب التفاوت الاقتصادي بين الأفراد والمجتمعات وتحليل جذوره.", coverUrl:"images/9.png", pdfUrl:"#" },
    { id:10, title:"نشيد", author:"آين راند", category:"أدب", description:"ترجمة أحمد رضا، رواية قصيرة تدور حول الفردانية في مواجهة المجتمع الجمعي القمعي.", coverUrl:"images/10.png", pdfUrl:"#" },
    { id:11, title:"مدخل إلى نظرية الخيار العام", author:"إيمون باتلر", category:"علوم سياسية", description:"شرح مبسّط لنظرية الخيار العام وتطبيقاتها في فهم السلوك السياسي وصنع القرار.", coverUrl:"images/11.png", pdfUrl:"#" },
    { id:12, title:"العقلانية", author:"ستيفن بينكر", category:"فلسفة", description:"ما هي العقلانية؟ ولماذا تبدو نادرة؟ ولماذا هي ضرورية؟ ترجمة أحمد رضا، رزان حميدة، حازم موسى، ميرا جلدي.", coverUrl:"images/12.png", pdfUrl:"#" }
  ];

  /* =========================================================
     STATE
  ========================================================= */
  let allBooks = [];
  let filteredBooks = [];
  let currentPage = 1;

  /* =========================================================
     DOM REFS
  ========================================================= */
  const loaderWrap    = document.getElementById('loaderWrap');
  const booksGrid      = document.getElementById('booksGrid');
  const emptyState     = document.getElementById('emptyState');
  const pagination      = document.getElementById('pagination');
  const searchInput    = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');
  const resultsCount   = document.getElementById('resultsCount');
  const prevBtn        = document.getElementById('prevBtn');
  const nextBtn        = document.getElementById('nextBtn');
  const pageIndicator  = document.getElementById('pageIndicator');
  const statTotal      = document.getElementById('statTotal');
  const statCats       = document.getElementById('statCats');
  const navLinks       = document.getElementById('navLinks');
  const navToggle      = document.getElementById('navToggle');
  const navbarEl2      = document.getElementById('navbar');

  const modalOverlay   = document.getElementById('modalOverlay');
  const modalClose     = document.getElementById('modalClose');
  const modalCover     = document.getElementById('modalCover');
  const modalBadge     = document.getElementById('modalBadge');
  const modalTitle     = document.getElementById('modalTitle');
  const modalAuthor    = document.getElementById('modalAuthor');
  const modalDesc      = document.getElementById('modalDesc');
  const modalDownload  = document.getElementById('modalDownload');

  const openAddBookBtn   = document.getElementById('openAddBookBtn');
  const addBookOverlay   = document.getElementById('addBookOverlay');
  const addBookClose     = document.getElementById('addBookClose');
  const addBookForm      = document.getElementById('addBookForm');
  const addBookMsg       = document.getElementById('addBookMsg');
  const addBookSubmitBtn = document.getElementById('addBookSubmitBtn');
  const fieldTitle       = document.getElementById('fieldTitle');
  const fieldAuthor      = document.getElementById('fieldAuthor');
  const fieldCategory    = document.getElementById('fieldCategory');
  const fieldDesc        = document.getElementById('fieldDesc');
  const fieldPdf         = document.getElementById('fieldPdf');
  const fieldCover       = document.getElementById('fieldCover');
  const fieldWebsite     = document.getElementById('fieldWebsite');
  const categoryList     = document.getElementById('categoryList');

  /* =========================================================
     THEME (Dark / Light) — persisted in localStorage
  ========================================================= */
  function applyTheme(theme){
    document.body.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    document.getElementById('navThemeBtn').textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('bookverse-theme', theme);
  }

  function toggleTheme(){
    const current = document.body.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  (function initTheme(){
    const saved = localStorage.getItem('bookverse-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  })();

  document.getElementById('navThemeBtn').addEventListener('click', toggleTheme);

  /* =========================================================
     MOBILE NAV TOGGLE
  ========================================================= */
  navToggle.addEventListener('click', () => {
    const isOpen = navbarEl2.classList.toggle('nav-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
  function closeMobileNav(){
    navbarEl2.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('click', (e) => {
    if(navbarEl2.classList.contains('nav-open') && !navbarEl2.contains(e.target)){
      closeMobileNav();
    }
  });

  const footerYearEl = document.getElementById('footerYear');
  if(footerYearEl) footerYearEl.textContent = new Date().getFullYear();

  /* =========================================================
     CSV → JSON PARSER
  ========================================================= */
  function csvToJson(csv){
    const lines = csv.trim().split(/\r?\n/);
    if(lines.length < 2) return [];
    const headers = parseCsvLine(lines[0]).map(h => h.trim());
    const result = [];
    for(let i = 1; i < lines.length; i++){
      if(!lines[i].trim()) continue;
      const values = parseCsvLine(lines[i]);
      const obj = {};
      headers.forEach((h, idx) => { obj[h] = (values[idx] || '').trim(); });
      result.push(obj);
    }
    return result;
  }

  // Handles simple quoted fields with commas inside them
  function parseCsvLine(line){
    const result = [];
    let current = '';
    let inQuotes = false;
    for(let i = 0; i < line.length; i++){
      const char = line[i];
      if(char === '"'){
        if(inQuotes && line[i+1] === '"'){ current += '"'; i++; }
        else{ inQuotes = !inQuotes; }
      } else if(char === ',' && !inQuotes){
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  /* =========================================================
     FETCH BOOKS (Google Sheet CSV or fallback mock)
  ========================================================= */
  async function fetchBooks(){
    let liveBooks = [];

    // 1) المصدر الأساسي: نفس Apps Script (بيانات حيّة من الشيت مباشرة، من غير أي تأخير كاش)
    if(ADD_BOOK_SCRIPT_URL){
      try{
        const response = await fetch(ADD_BOOK_SCRIPT_URL + '?action=list');
        if(!response.ok) throw new Error('فشل تحميل البيانات من الـ Script: ' + response.status);
        const data = await response.json();
        if(data.status === 'success' && Array.isArray(data.books)){
          liveBooks = data.books;
        }
      }catch(err){
        console.warn('تعذر تحميل البيانات من Apps Script، هيتم تجربة رابط الـ CSV.', err);
      }
    }

    // 2) لو مفيش كتب من الـ Script، جرّب رابط الـ CSV المنشور كاحتياطي
    if(!liveBooks.length && SHEET_URL){
      try{
        const response = await fetch(SHEET_URL);
        if(!response.ok) throw new Error('فشل تحميل بيانات الشيت: ' + response.status);
        const csvText = await response.text();
        const json = csvToJson(csvText);
        if(json.length) liveBooks = json;
      }catch(err){
        console.error('تعذر تحميل البيانات من Google Sheet.', err);
      }
    }

    // 3) الكتب الحقيقية من الشيت هي المصدر الوحيد. لو الشيت فاضي تمامًا (نادر)، اعرض بيانات تجريبية بدل صفحة فاضية.
    return liveBooks.length ? liveBooks : mockBooks;
  }

  /* =========================================================
     RENDER: CATEGORY OPTIONS
  ========================================================= */
  function populateCategories(books){
    const categories = [...new Set(books.map(b => b.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));

    if(categoryList){
      categoryList.innerHTML = categories.map(cat => `<option value="${escapeHtml(cat)}"></option>`).join('');
    }
    categoryFilter.innerHTML = '<option value="all">كل المجالات</option>' +
      categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    countUp(statCats, categories.length, 700);
    renderNavCategories(categories);
  }

  /* =========================================================
     RENDER: HEADER CATEGORY LINKS
  ========================================================= */
  function renderNavCategories(categories){
    const savedCategory = localStorage.getItem('bookverse-last-category') || 'all';
    const items = ['all', ...categories];

    navLinks.innerHTML = items.map(cat => {
      const label = cat === 'all' ? 'كل المجالات' : escapeHtml(cat);
      const isActive = cat === savedCategory;
      return `<li><a href="#library" data-cat="${escapeHtml(cat)}" class="nav-cat-link${isActive ? ' active' : ''}">${label}</a></li>`;
    }).join('');

    if(items.includes(savedCategory)){
      categoryFilter.value = savedCategory;
    }

    navLinks.querySelectorAll('.nav-cat-link').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = a.getAttribute('data-cat');
        categoryFilter.value = cat;
        applyFilters();
        setActiveNavCategory(cat);
        localStorage.setItem('bookverse-last-category', cat);
        scrollToLibrary();
        closeMobileNav();
      });
    });
  }

  function setActiveNavCategory(cat){
    navLinks.querySelectorAll('.nav-cat-link').forEach(a => {
      a.classList.toggle('active', a.getAttribute('data-cat') === cat);
    });
  }

  /* =========================================================
     RENDER: BOOK CARDS
  ========================================================= */
  function escapeHtml(str){
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function renderBooks(){
    const start = (currentPage - 1) * BOOKS_PER_PAGE;
    const pageBooks = filteredBooks.slice(start, start + BOOKS_PER_PAGE);

    booksGrid.innerHTML = '';

    if(filteredBooks.length === 0){
      emptyState.style.display = 'block';
      pagination.style.display = 'none';
      resultsCount.textContent = '';
      return;
    }

    emptyState.style.display = 'none';
    pagination.style.display = 'flex';
    resultsCount.textContent = `${filteredBooks.length} نتيجة`;

    const fragment = document.createDocumentFragment();
    pageBooks.forEach(book => {
      const card = document.createElement('div');
      card.className = 'book-card';
      card.innerHTML = `
        <img class="book-cover" src="${escapeHtml(book.coverUrl || 'https://placehold.co/300x400/8B5CF6/FFFFFF?text=Book')}" alt="غلاف كتاب ${escapeHtml(book.title || '')}" loading="lazy">
        <div class="book-info">
          <span class="book-badge">${escapeHtml(book.category || 'عام')}</span>
          <h3 class="book-title">${escapeHtml(book.title || 'بدون عنوان')}</h3>
          <p class="book-author">${escapeHtml(book.author || 'مؤلف غير معروف')}</p>
          <button class="book-btn" data-id="${escapeHtml(book.id)}">عرض التفاصيل</button>
        </div>
      `;
      fragment.appendChild(card);
    });
    booksGrid.appendChild(fragment);

    observeCards();
    updatePaginationUI();
  }

  function updatePaginationUI(){
    const totalPages = Math.max(1, Math.ceil(filteredBooks.length / BOOKS_PER_PAGE));
    pageIndicator.textContent = `${currentPage} / ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
  }

  /* =========================================================
     INTERSECTION OBSERVER — card entrance animation
  ========================================================= */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  function observeCards(){
    document.querySelectorAll('.book-card:not(.in-view)').forEach(card => io.observe(card));
  }

  /* =========================================================
     FILTERING
  ========================================================= */
  function applyFilters(){
    const query = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    filteredBooks = allBooks.filter(book => {
      const matchesQuery = !query ||
        (book.title && book.title.toLowerCase().includes(query)) ||
        (book.author && book.author.toLowerCase().includes(query));
      const matchesCategory = category === 'all' || book.category === category;
      return matchesQuery && matchesCategory;
    });

    currentPage = 1;
    renderBooks();
  }

  searchInput.addEventListener('input', debounce(applyFilters, 250));
  categoryFilter.addEventListener('change', () => {
    setActiveNavCategory(categoryFilter.value);
    localStorage.setItem('bookverse-last-category', categoryFilter.value);
    applyFilters();
  });

  function debounce(fn, delay){
    let timer;
    return function(...args){
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /* =========================================================
     PAGINATION EVENTS
  ========================================================= */
  prevBtn.addEventListener('click', () => {
    if(currentPage > 1){ currentPage--; renderBooks(); scrollToLibrary(); }
  });
  nextBtn.addEventListener('click', () => {
    const totalPages = Math.max(1, Math.ceil(filteredBooks.length / BOOKS_PER_PAGE));
    if(currentPage < totalPages){ currentPage++; renderBooks(); scrollToLibrary(); }
  });
  function scrollToLibrary(){
    document.getElementById('library').scrollIntoView({ behavior:'smooth', block:'start' });
  }

  /* =========================================================
     MODAL
  ========================================================= */
  function openModal(book){
    modalCover.src = book.coverUrl || 'https://placehold.co/300x400/8B5CF6/FFFFFF?text=Book';
    modalCover.alt = 'غلاف كتاب ' + (book.title || '');
    modalBadge.textContent = book.category || 'عام';
    modalTitle.textContent = book.title || 'بدون عنوان';
    modalAuthor.textContent = 'بقلم: ' + (book.author || 'غير معروف');
    modalDesc.textContent = book.description || 'لا يوجد وصف متاح لهذا الكتاب حاليًا.';
    modalDownload.href = book.pdfUrl || '#';

    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(){
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  booksGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.book-btn');
    if(!btn) return;
    const id = btn.getAttribute('data-id');
    const book = allBooks.find(b => String(b.id) === String(id));
    if(book) openModal(book);
  });

  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if(e.target === modalOverlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && modalOverlay.classList.contains('active')) closeModal();
  });

  /* =========================================================
     ADD BOOK MODAL
  ========================================================= */
  function openAddBookModal(){
    addBookOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeAddBookModal(){
    addBookOverlay.classList.remove('active');
    document.body.style.overflow = '';
    addBookMsg.textContent = '';
    addBookMsg.className = 'form-msg';
  }

  function showAddBookMsg(text, type){
    addBookMsg.textContent = text;
    addBookMsg.className = 'form-msg ' + type;
  }

  openAddBookBtn.addEventListener('click', openAddBookModal);
  addBookClose.addEventListener('click', closeAddBookModal);
  addBookOverlay.addEventListener('click', (e) => {
    if(e.target === addBookOverlay) closeAddBookModal();
  });
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && addBookOverlay.classList.contains('active')) closeAddBookModal();
  });

  function fileToBase64(file){
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(new Error('تعذرت قراءة الملف'));
      reader.readAsDataURL(file);
    });
  }

  const MAX_PDF_SIZE  = 25 * 1024 * 1024; // 25MB
  const MAX_COVER_SIZE = 5  * 1024 * 1024; // 5MB

  addBookForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Honeypot: bots fill hidden fields, humans don't
    if(fieldWebsite.value){ return; }

    const title = fieldTitle.value.trim();
    const pdfFile = fieldPdf.files[0];
    const coverFile = fieldCover.files[0];

    if(!title){
      showAddBookMsg('من فضلك اكتب عنوان الكتاب.', 'error');
      return;
    }
    if(!pdfFile){
      showAddBookMsg('من فضلك اختر ملف الـ PDF الخاص بالكتاب.', 'error');
      return;
    }
    if(pdfFile.size > MAX_PDF_SIZE){
      showAddBookMsg('حجم الملف كبير جدًا. برجاء رفع ملف أصغر من 25 ميجا.', 'error');
      return;
    }
    if(coverFile && coverFile.size > MAX_COVER_SIZE){
      showAddBookMsg('حجم صورة الغلاف كبير جدًا. برجاء اختيار صورة أصغر من 5 ميجا.', 'error');
      return;
    }
    if(!ADD_BOOK_SCRIPT_URL){
      showAddBookMsg('ميزة إضافة الكتب لسه متفعّلتش من صاحب الموقع.', 'error');
      return;
    }

    addBookSubmitBtn.disabled = true;
    addBookSubmitBtn.textContent = 'جارٍ الرفع... ممكن ياخد لحظات';
    showAddBookMsg('', '');

    try{
      const pdfBase64 = await fileToBase64(pdfFile);
      let coverBase64 = '', coverName = '', coverMime = '';
      if(coverFile){
        coverBase64 = await fileToBase64(coverFile);
        coverName = coverFile.name;
        coverMime = coverFile.type || 'image/jpeg';
      }

      const payload = {
        title,
        author: fieldAuthor.value.trim(),
        category: fieldCategory.value.trim() || 'عام',
        description: fieldDesc.value.trim(),
        pdfBase64,
        pdfName: pdfFile.name,
        pdfMime: pdfFile.type || 'application/pdf',
        coverBase64, coverName, coverMime
      };

      const res = await fetch(ADD_BOOK_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      if(!res.ok) throw new Error('فشل الاتصال بالخادم');
      const data = await res.json();

      if(data.status === 'success' && data.book){
        showAddBookMsg('تم نشر الكتاب بنجاح! تقدر تشوفه في المكتبة دلوقتي.', 'success');
        allBooks.unshift(data.book);
        populateCategories(allBooks);
        countUp(statTotal, allBooks.length);
        applyFilters();
        addBookForm.reset();
        setTimeout(closeAddBookModal, 1800);
      } else {
        showAddBookMsg(data.message || 'حصل خطأ غير متوقع، حاول تاني.', 'error');
      }
    } catch(err){
      console.error('Add book failed:', err);
      showAddBookMsg('تعذر رفع الكتاب، تأكد من اتصالك بالإنترنت وحاول مرة أخرى.', 'error');
    } finally {
      addBookSubmitBtn.disabled = false;
      addBookSubmitBtn.textContent = 'نشر الكتاب';
    }
  });

  /* =========================================================
     INIT
  ========================================================= */
  async function init(){
    loaderWrap.style.display = 'grid';
    booksGrid.style.display = 'none';

    const books = await fetchBooks();
    allBooks = books.map((b, idx) => ({
      id: b.id || (idx + 1),
      title: b.title || '',
      author: b.author || '',
      category: b.category || 'عام',
      description: b.description || '',
      coverUrl: b.coverUrl || 'https://placehold.co/300x400/8B5CF6/FFFFFF?text=Book',
      pdfUrl: b.pdfUrl || '#'
    }));

    filteredBooks = [...allBooks];
    populateCategories(allBooks);
    countUp(statTotal, allBooks.length);

    if(categoryFilter.value && categoryFilter.value !== 'all'){
      applyFilters();
    }

    loaderWrap.style.display = 'none';
    booksGrid.style.display = 'grid';

    renderBooks();
  }

  /* =========================================================
     COUNT-UP ANIMATION for hero stats
  ========================================================= */
  function countUp(el, target, duration = 900){
    if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      el.textContent = target;
      return;
    }
    const start = performance.now();
    function tick(now){
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if(progress < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    }
    requestAnimationFrame(tick);
  }

  /* =========================================================
     NAVBAR — shadow state on scroll
  ========================================================= */
  const navbarEl = document.getElementById('navbar');
  function updateNavbarState(){
    navbarEl.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  document.addEventListener('scroll', updateNavbarState, { passive:true });
  updateNavbarState();

  init();

})();
