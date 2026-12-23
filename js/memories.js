// Memory Lane — local-only memory manager.
// Data is stored in this browser's LocalStorage. Uploaded images are resized
// to reduce storage use. Clearing browser site data will remove saved memories.
(() => {
  "use strict";

  const STORAGE_KEY = "memoryLane.memories.v1";
  const $ = id => document.getElementById(id);
  const els = {
    list: $("timeline-container"), empty: $("empty-state"), count: $("memory-count"),
    search: $("search-input"), sort: $("sort-select"), filters: $("category-filters"),
    dialog: $("memory-dialog"), detail: $("detail-dialog"), form: $("memory-form"),
    title: $("memory-title"), date: $("memory-date"), category: $("memory-category"),
    description: $("memory-description"), image: $("memory-image"), imagePreview: $("image-preview"),
    removeImage: $("remove-image"), error: $("form-error"), formTitle: $("form-title"),
    id: $("memory-id"), detailContent: $("detail-content"), toast: $("toast")
  };

  let memories = loadMemories();
  let activeCategory = "All";
  let pendingImage = "";
  let removePendingImage = false;
  let toastTimer;

  function loadMemories() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn("Could not read saved memories:", error);
      return [];
    }
  }

  function saveMemories() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
      return true;
    } catch (error) {
      console.error(error);
      showToast("Browser storage is full. Try a smaller photo or remove an old memory.");
      return false;
    }
  }

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, {
      day: "numeric", month: "long", year: "numeric"
    });
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 3000);
  }

  function getVisibleMemories() {
    const term = els.search.value.trim().toLowerCase();
    let result = memories.filter(memory => {
      const matchesCategory = activeCategory === "All" || memory.category === activeCategory;
      const matchesText = !term || `${memory.title} ${memory.description} ${memory.category}`.toLowerCase().includes(term);
      return matchesCategory && matchesText;
    });
    if (els.sort.value === "oldest") result.sort((a, b) => a.date.localeCompare(b.date));
    else if (els.sort.value === "az") result.sort((a, b) => a.title.localeCompare(b.title));
    else result.sort((a, b) => b.date.localeCompare(a.date));
    return result;
  }

  function render() {
    const visible = getVisibleMemories();
    els.count.textContent = `${memories.length} ${memories.length === 1 ? "memory" : "memories"} saved`;
    els.list.innerHTML = "";

    if (!visible.length) {
      els.empty.classList.add("show");
      const heading = memories.length ? "No moments found." : "Your story starts here.";
      els.empty.querySelector("h3").textContent = heading;
      els.empty.querySelector("p").textContent = memories.length
        ? "Try another search or category, or add a new memory."
        : "You haven't saved any memories yet. Add your first moment and make this space yours.";
      return;
    }
    els.empty.classList.remove("show");

    const groups = new Map();
    visible.forEach(memory => {
      const year = memory.date ? memory.date.slice(0, 4) : "Undated";
      if (!groups.has(year)) groups.set(year, []);
      groups.get(year).push(memory);
    });

    for (const [year, group] of groups) {
      const section = document.createElement("section");
      section.className = "year-group";
      const label = document.createElement("h3");
      label.className = "year-label";
      label.textContent = year;
      const cards = document.createElement("div");
      cards.className = "year-memories";

      group.forEach(memory => {
        const tile = document.createElement("article");
        tile.className = "memory-tile";
        const image = memory.image
          ? `<img src="${memory.image}" alt="${escapeHTML(memory.title)}">`
          : `<span class="no-photo">✳</span>`;
        tile.innerHTML = `
          <div class="memory-polaroid" role="button" tabindex="0" aria-label="View ${escapeHTML(memory.title)}">
            <div class="memory-image">${image}</div>
            <div class="memory-meta">
              <span class="memory-category">${escapeHTML(memory.category)}</span>
              <h3>${escapeHTML(memory.title)}</h3>
              <p>${escapeHTML(memory.description || "A moment worth keeping.")}</p>
              <time>${escapeHTML(formatDate(memory.date))}</time>
            </div>
          </div>
          <div class="tile-actions">
            <button class="tiny-action" data-action="edit" type="button">Edit</button>
            <button class="tiny-action" data-action="delete" type="button">Delete</button>
          </div>`;
        const card = tile.querySelector(".memory-polaroid");
        card.addEventListener("click", () => openDetail(memory.id));
        card.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openDetail(memory.id); }
        });
        tile.querySelector('[data-action="edit"]').addEventListener("click", () => openForm(memory));
        tile.querySelector('[data-action="delete"]').addEventListener("click", () => deleteMemory(memory.id));
        cards.appendChild(tile);
      });

      section.append(label, cards);
      els.list.appendChild(section);
    }
  }

  function openForm(memory = null) {
    els.form.reset();
    els.error.textContent = "";
    pendingImage = memory?.image || "";
    removePendingImage = false;
    els.id.value = memory?.id || "";
    els.formTitle.textContent = memory ? "Edit your memory" : "Add a memory";
    els.title.value = memory?.title || "";
    els.date.value = memory?.date || new Date().toISOString().slice(0, 10);
    els.category.value = memory?.category || "College";
    els.description.value = memory?.description || "";
    updatePreview();
    els.dialog.showModal();
    els.title.focus();
  }

  function updatePreview() {
    if (pendingImage && !removePendingImage) {
      els.imagePreview.innerHTML = `<img src="${pendingImage}" alt="Selected photo preview">`;
      els.removeImage.hidden = false;
    } else {
      els.imagePreview.innerHTML = `<span>＋</span><small>Choose a photo to make this memory yours</small>`;
      els.removeImage.hidden = true;
    }
  }

  function resizeImage(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read that image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("That image could not be opened."));
        img.onload = () => {
          const maxSide = 1100;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleImageChange() {
    const file = els.image.files[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      els.error.textContent = "Please choose an image smaller than 12 MB.";
      els.image.value = "";
      return;
    }
    els.error.textContent = "Preparing your photo…";
    try {
      pendingImage = await resizeImage(file);
      removePendingImage = false;
      updatePreview();
      els.error.textContent = "";
    } catch (error) {
      els.error.textContent = error.message;
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const title = els.title.value.trim();
    const date = els.date.value;
    if (!title || !date) {
      els.error.textContent = "Please add a title and date.";
      return;
    }
    const existing = memories.find(item => item.id === els.id.value);
    const memory = {
      id: existing?.id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
      title,
      date,
      category: els.category.value,
      description: els.description.value.trim(),
      image: removePendingImage ? "" : pendingImage,
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    const previous = memories;
    memories = existing ? memories.map(item => item.id === memory.id ? memory : item) : [...memories, memory];
    if (!saveMemories()) {
      memories = previous;
      return;
    }
    els.dialog.close();
    render();
    showToast(existing ? "Memory updated." : "A new memory has been saved.");
  }

  function deleteMemory(id) {
    const memory = memories.find(item => item.id === id);
    if (!memory || !confirm(`Delete "${memory.title}"? This cannot be undone.`)) return;
    const previous = memories;
    memories = memories.filter(item => item.id !== id);
    if (!saveMemories()) { memories = previous; return; }
    if (els.detail.open) els.detail.close();
    render();
    showToast("Memory deleted.");
  }

  function openDetail(id) {
    const memory = memories.find(item => item.id === id);
    if (!memory) return;
    const photo = memory.image ? `<img class="detail-photo" src="${memory.image}" alt="${escapeHTML(memory.title)}">` : "";
    els.detailContent.innerHTML = `
      <div class="detail-content">
        ${photo}
        <span class="memory-category">${escapeHTML(memory.category)}</span>
        <h2>${escapeHTML(memory.title)}</h2>
        <span class="detail-date">${escapeHTML(formatDate(memory.date))}</span>
        <p>${escapeHTML(memory.description || "A moment worth keeping.")}</p>
        <div class="detail-buttons">
          <button class="button button-light" type="button" data-detail-edit>Edit memory</button>
          <button class="button button-dark" type="button" data-detail-close>Close</button>
        </div>
      </div>`;
    els.detailContent.querySelector("[data-detail-edit]").addEventListener("click", () => {
      els.detail.close();
      openForm(memory);
    });
    els.detailContent.querySelector("[data-detail-close]").addEventListener("click", () => els.detail.close());
    els.detail.showModal();
  }

  // Events
  $("add-memory").addEventListener("click", () => openForm());
  $("add-memory-top").addEventListener("click", () => openForm());
  $("empty-add").addEventListener("click", () => openForm());
  els.form.addEventListener("submit", handleSubmit);
  els.image.addEventListener("change", handleImageChange);
  els.removeImage.addEventListener("click", () => {
    pendingImage = "";
    removePendingImage = true;
    els.image.value = "";
    updatePreview();
  });
  els.search.addEventListener("input", render);
  els.sort.addEventListener("change", render);
  els.filters.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    els.filters.querySelectorAll(".filter-chip").forEach(chip => chip.classList.toggle("active", chip === button));
    render();
  });
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => {
    const dialog = button.closest("dialog");
    if (dialog) dialog.close();
  }));
  [els.dialog, els.detail].forEach(dialog => {
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  });

  render();
})();
