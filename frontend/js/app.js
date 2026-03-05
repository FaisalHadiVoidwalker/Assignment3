const API_PRODUCTS = "../endpoints/products.php";
const API_CATEGORIES = "../endpoints/categories.php";

let products = [];
let categories = [];
let filteredProducts = [];
let currentPage = 1;
let pageSize = 5;
let stockChartInstance = null;

const refs = {
  feedbackAlert: document.getElementById("feedbackAlert"),
  productsTableBody: document.getElementById("productsTableBody"),
  statProducts: document.getElementById("statProducts"),
  statCategories: document.getElementById("statCategories"),
  statLowStock: document.getElementById("statLowStock"),
  statValue: document.getElementById("statValue"),
  searchInput: document.getElementById("searchInput"),
  searchResetBtn: document.getElementById("searchResetBtn"),
  pageSizeSelect: document.getElementById("pageSizeSelect"),
  paginationInfo: document.getElementById("paginationInfo"),
  prevPageBtn: document.getElementById("prevPageBtn"),
  nextPageBtn: document.getElementById("nextPageBtn"),
  refreshBtn: document.getElementById("refreshBtn"),
  addProductForm: document.getElementById("addProductForm"),
  editProductForm: document.getElementById("editProductForm"),
  addSubmitBtn: document.getElementById("addSubmitBtn"),
  editSubmitBtn: document.getElementById("editSubmitBtn"),
  addNamaBarang: document.getElementById("addNamaBarang"),
  addHarga: document.getElementById("addHarga"),
  addStok: document.getElementById("addStok"),
  addCategoryId: document.getElementById("addCategoryId"),
  editProductId: document.getElementById("editProductId"),
  editNamaBarang: document.getElementById("editNamaBarang"),
  editHarga: document.getElementById("editHarga"),
  editStok: document.getElementById("editStok"),
  editCategoryId: document.getElementById("editCategoryId"),
  stockChartCanvas: document.getElementById("stockChart"),
};

const addProductModal = new bootstrap.Modal(document.getElementById("addProductModal"));
const editProductModal = new bootstrap.Modal(document.getElementById("editProductModal"));

// Utility: tampilkan alert feedback di atas dashboard.
function showFeedback(message, type = "success") {
  refs.feedbackAlert.className = `alert alert-${type} mb-3`;
  refs.feedbackAlert.textContent = message;
  refs.feedbackAlert.classList.remove("d-none");

  clearTimeout(showFeedback.timer);
  showFeedback.timer = setTimeout(() => {
    refs.feedbackAlert.classList.add("d-none");
  }, 2800);
}

// Utility: format angka ke mata uang rupiah.
function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

// Utility: request JSON standar untuk semua endpoint API.
async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch (_) {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.message || `Request gagal (${response.status})`);
  }

  return payload;
}

// Utility: escape HTML sederhana saat render text ke tabel.
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Update card statistik berdasarkan data produk & kategori saat ini.
function updateStatCards() {
  const lowStockCount = products.filter((item) => Number(item.stok || 0) <= 5).length;
  const inventoryValue = products.reduce((sum, item) => {
    return sum + Number(item.harga || 0) * Number(item.stok || 0);
  }, 0);

  refs.statProducts.textContent = products.length;
  refs.statCategories.textContent = categories.length;
  refs.statLowStock.textContent = lowStockCount;
  refs.statValue.textContent = formatCurrency(inventoryValue);
}

// Isi dropdown kategori pada form add/edit modal.
function populateCategorySelect(selectEl, selectedId = "") {
  if (!categories.length) {
    selectEl.innerHTML = `<option value="">Belum ada kategori</option>`;
    return;
  }

  selectEl.innerHTML = categories
    .map((item) => {
      const selected = String(item.id) === String(selectedId) ? "selected" : "";
      return `<option value="${item.id}" ${selected}>${escapeHtml(item.nama_kategori)}</option>`;
    })
    .join("");
}

// 1) Ambil data kategori dari API lalu isi dropdown modal.
async function loadCategories() {
  try {
    const response = await requestJson(API_CATEGORIES);
    categories = Array.isArray(response.data) ? response.data : [];

    populateCategorySelect(refs.addCategoryId);
    populateCategorySelect(refs.editCategoryId);
    updateStatCards();
  } catch (error) {
    showFeedback(error.message, "danger");
  }
}

// Render tabel produk berdasarkan data halaman aktif.
function renderProductsTable(pageData) {
  if (!pageData.length) {
    refs.productsTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-muted py-4">Data produk tidak ditemukan.</td>
      </tr>
    `;
    return;
  }

  refs.productsTableBody.innerHTML = pageData
    .map((item) => {
      return `
        <tr data-row-id="${item.id}">
          <td>${escapeHtml(item.nama_barang)}</td>
          <td>${formatCurrency(item.harga)}</td>
          <td>${Number(item.stok || 0)}</td>
          <td>${escapeHtml(item.nama_kategori || "Tanpa Kategori")}</td>
          <td class="text-end">
            <div class="action-btns d-inline-flex gap-1">
              <button class="btn btn-sm btn-outline-primary edit-btn" data-id="${item.id}">Edit</button>
              <button class="btn btn-sm btn-outline-danger delete-btn" data-id="${item.id}">Hapus</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

// 5) Pagination client-side untuk data hasil filter.
function paginateProducts() {
  pageSize = Number(refs.pageSizeSelect.value) || 5;

  const totalItems = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const pageData = filteredProducts.slice(startIndex, endIndex);

  renderProductsTable(pageData);

  if (totalItems === 0) {
    refs.paginationInfo.textContent = "Tidak ada data";
  } else {
    const first = startIndex + 1;
    const last = Math.min(endIndex, totalItems);
    refs.paginationInfo.textContent = `Menampilkan ${first}-${last} dari ${totalItems} | Halaman ${currentPage}/${totalPages}`;
  }

  refs.prevPageBtn.disabled = currentPage <= 1;
  refs.nextPageBtn.disabled = currentPage >= totalPages;
}

// 4) Pencarian produk client-side berdasarkan nama barang dan nama kategori.
function searchProduct() {
  const keyword = refs.searchInput.value.trim().toLowerCase();

  filteredProducts = products.filter((item) => {
    const name = String(item.nama_barang || "").toLowerCase();
    const category = String(item.nama_kategori || "").toLowerCase();
    return name.includes(keyword) || category.includes(keyword);
  });

  currentPage = 1;
  paginateProducts();
}

// 6) Render grafik stok per produk dengan Chart.js.
function loadChart() {
  const labels = products.map((item) => item.nama_barang);
  const stockData = products.map((item) => Number(item.stok || 0));

  if (stockChartInstance) {
    stockChartInstance.destroy();
  }

  stockChartInstance = new Chart(refs.stockChartCanvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Jumlah Stok",
          data: stockData,
          borderWidth: 1,
          borderRadius: 8,
          backgroundColor: "rgba(13, 110, 253, 0.55)",
          borderColor: "rgba(13, 110, 253, 0.95)",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0,
          },
        },
      },
    },
  });
}

// 0) Load produk utama dari API, lalu sinkronkan semua komponen dashboard.
async function loadProducts() {
  try {
    const response = await requestJson(API_PRODUCTS);
    products = Array.isArray(response.data) ? response.data : [];

    updateStatCards();
    searchProduct();
    loadChart();
  } catch (error) {
    showFeedback(error.message, "danger");
    refs.productsTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-danger py-4">${escapeHtml(error.message)}</td>
      </tr>
    `;
  }
}

// 1) Tambah produk via modal Add menggunakan Fetch POST (tanpa reload halaman).
async function addProduct(event) {
  event.preventDefault();

  const payload = {
    nama_barang: refs.addNamaBarang.value.trim(),
    harga: Number(refs.addHarga.value),
    stok: Number(refs.addStok.value),
    category_id: Number(refs.addCategoryId.value),
  };

  refs.addSubmitBtn.disabled = true;
  refs.addSubmitBtn.textContent = "Menyimpan...";

  try {
    await requestJson(API_PRODUCTS, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    refs.addProductForm.reset();
    addProductModal.hide();
    await loadProducts();
    showFeedback("Produk berhasil ditambahkan.", "success");
  } catch (error) {
    showFeedback(error.message, "danger");
  } finally {
    refs.addSubmitBtn.disabled = false;
    refs.addSubmitBtn.textContent = "Simpan";
  }
}

// Buka modal edit dengan data produk terpilih.
function openEditModal(productId) {
  const selected = products.find((item) => Number(item.id) === Number(productId));
  if (!selected) {
    showFeedback("Produk tidak ditemukan.", "danger");
    return;
  }

  refs.editProductId.value = selected.id;
  refs.editNamaBarang.value = selected.nama_barang || "";
  refs.editHarga.value = Number(selected.harga || 0);
  refs.editStok.value = Number(selected.stok || 0);
  populateCategorySelect(refs.editCategoryId, selected.category_id);

  editProductModal.show();
}

// 2) Edit produk via modal Edit menggunakan Fetch PUT (tanpa reload halaman).
async function editProduct(event) {
  event.preventDefault();

  const id = Number(refs.editProductId.value);
  const payload = {
    nama_barang: refs.editNamaBarang.value.trim(),
    harga: Number(refs.editHarga.value),
    stok: Number(refs.editStok.value),
    category_id: Number(refs.editCategoryId.value),
  };

  refs.editSubmitBtn.disabled = true;
  refs.editSubmitBtn.textContent = "Menyimpan...";

  try {
    await requestJson(`${API_PRODUCTS}?id=${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    editProductModal.hide();
    await loadProducts();
    showFeedback("Produk berhasil diperbarui.", "success");
  } catch (error) {
    showFeedback(error.message, "danger");
  } finally {
    refs.editSubmitBtn.disabled = false;
    refs.editSubmitBtn.textContent = "Update";
  }
}

// 3) Hapus produk dengan konfirmasi lalu update tabel tanpa reload halaman.
async function deleteProduct(productId) {
  const confirmDelete = window.confirm("Yakin ingin menghapus produk ini?");
  if (!confirmDelete) return;

  try {
    await requestJson(`${API_PRODUCTS}?id=${Number(productId)}`, {
      method: "DELETE",
    });

    products = products.filter((item) => Number(item.id) !== Number(productId));
    updateStatCards();
    searchProduct();
    loadChart();

    showFeedback("Produk berhasil dihapus.", "success");
  } catch (error) {
    showFeedback(error.message, "danger");
  }
}

// Delegasi klik tombol Edit/Hapus pada tabel.
function bindTableActions() {
  refs.productsTableBody.addEventListener("click", (event) => {
    const editBtn = event.target.closest(".edit-btn");
    const deleteBtn = event.target.closest(".delete-btn");

    if (editBtn) {
      openEditModal(editBtn.dataset.id);
      return;
    }

    if (deleteBtn) {
      deleteProduct(deleteBtn.dataset.id);
    }
  });
}

// Event listener untuk search, pagination, modal submit, dan refresh.
function bindEvents() {
  refs.searchInput.addEventListener("input", searchProduct);

  refs.searchResetBtn.addEventListener("click", () => {
    refs.searchInput.value = "";
    searchProduct();
  });

  refs.pageSizeSelect.addEventListener("change", () => {
    currentPage = 1;
    paginateProducts();
  });

  refs.prevPageBtn.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage -= 1;
      paginateProducts();
    }
  });

  refs.nextPageBtn.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
    if (currentPage < totalPages) {
      currentPage += 1;
      paginateProducts();
    }
  });

  refs.addProductForm.addEventListener("submit", addProduct);
  refs.editProductForm.addEventListener("submit", editProduct);

  refs.refreshBtn.addEventListener("click", async () => {
    await Promise.all([loadCategories(), loadProducts()]);
    showFeedback("Data dashboard berhasil diperbarui.", "success");
  });
}

// Inisialisasi dashboard.
async function init() {
  bindTableActions();
  bindEvents();
  await loadCategories();
  await loadProducts();
}

init();
