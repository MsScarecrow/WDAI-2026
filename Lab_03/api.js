const productsBody = document.getElementById("products-body");
const query = document.getElementById("filter");
const sortSelect = document.getElementById("sort-select");

let allProducts = [];

function getSortedProducts() {
  const searchFor = query.value.trim().toLowerCase();
  const sortBy = sortSelect.value;

  const filtered = allProducts.filter((product) => {
    const title = product.title.toLowerCase();
    const description = product.description.toLowerCase();
    return title.includes(searchFor) || description.includes(searchFor);
  });

  const sorted = [...filtered];

  if (sortBy === "asc") {
    sorted.sort((a, b) =>
      a.title.localeCompare(b.title, "pl", { sensitivity: "base" })
    );
  } else if (sortBy === "desc") {
    sorted.sort((a, b) =>
      b.title.localeCompare(a.title, "pl", { sensitivity: "base" })
    );
  } else {
    sorted.sort((a, b) => a.originalIndex - b.originalIndex);
  }

  return sorted;
}

function printProducts() {
  productsBody.innerHTML = "";

  const items = getSortedProducts();

  if (items.length === 0) {
    productsBody.innerHTML = `<tr><td colspan="3">Brak wyników pasujących do frazy.</td></tr>`;
    return;
  }

  for (const product of items) {
    const tr = document.createElement("tr");

    const imgTd = document.createElement("td");
    const img = document.createElement("img");
    img.src = product.thumbnail;
    img.alt = product.title;
    imgTd.appendChild(img);

    const titleTd = document.createElement("td");
    titleTd.textContent = product.title;

    const descTd = document.createElement("td");
    descTd.textContent = product.description;

    tr.append(imgTd, titleTd, descTd);
    productsBody.appendChild(tr);
  }
}

async function loadProducts() {
  const response = await fetch("https://dummyjson.com/products");
  const data = await response.json();

  allProducts = data.products.slice(0, 30).map((product, index) => ({
    ...product,
    originalIndex: index,
  }));

  printProducts();
}

query.addEventListener("input", printProducts);
sortSelect.addEventListener("change", printProducts);

loadProducts();