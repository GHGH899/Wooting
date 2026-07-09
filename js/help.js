// Help page — FAQ accordion, search, and category filter

const faqItems = document.querySelectorAll(".faq-item");
const helpSearch = document.getElementById("help-search");
const noResults = document.getElementById("no-results");
const categoryCards = document.querySelectorAll(".help-category-card");

// Accordion toggle
faqItems.forEach((item) => {
  const btn = item.querySelector(".faq-question");
  btn.addEventListener("click", () => {
    const isOpen = item.classList.contains("open");
    faqItems.forEach((i) => i.classList.remove("open"));
    if (!isOpen) item.classList.add("open");
  });
});

// Search FAQ
function filterFaqs(query, category) {
  let visibleCount = 0;

  faqItems.forEach((item) => {
    const text = item.textContent.toLowerCase();
    const itemCategory = item.dataset.category;
    const matchesSearch = !query || text.includes(query);
    const matchesCategory = !category || category === "all" || itemCategory === category;

    if (matchesSearch && matchesCategory) {
      item.classList.remove("hidden");
      visibleCount++;
    } else {
      item.classList.remove("open");
      item.classList.add("hidden");
    }
  });

  if (noResults) {
    noResults.classList.toggle("visible", visibleCount === 0);
  }
}

if (helpSearch) {
  helpSearch.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase().trim();
    const activeCategory = document.querySelector(".help-category-card.active");
    const category = activeCategory ? activeCategory.dataset.category : "all";
    filterFaqs(query, category);
  });
}

// Category filter
categoryCards.forEach((card) => {
  card.addEventListener("click", (e) => {
    e.preventDefault();
    categoryCards.forEach((c) => c.classList.remove("active"));
    card.classList.add("active");

    const category = card.dataset.category;
    const query = helpSearch ? helpSearch.value.toLowerCase().trim() : "";
    filterFaqs(query, category);

    document.getElementById("faq-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});
