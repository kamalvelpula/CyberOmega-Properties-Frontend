
const API_URL = "https://cyberomega-ads-backend-production.up.railway.app/api";

let properties = [];
let featuredProperties = [];
let areas = [];

const adsContainer = document.getElementById("adsContainer");
const featuredContainer = document.getElementById("featuredAdsContainer");

const searchInput = document.getElementById("searchInput");
const propertyTypeSelect = document.getElementById("propertyType");
const areaSelect = document.getElementById("areaFilter");
const postAreaSelect = document.getElementById("postAreaSelect");

const searchBtn = document.getElementById("searchBtn");
const showAllBtn = document.getElementById("showAllBtn");

const propertyForm = document.getElementById("propertyForm");
const formMessage = document.getElementById("formMessage");
const submitPropertyBtn = document.getElementById("submitPropertyBtn");

function formatPrice(price) {
    const amount = Number(price) || 0;

    if (amount >= 10000000) return "₹" + (amount / 10000000).toFixed(2) + " Cr";
    if (amount >= 100000) return "₹" + (amount / 100000).toFixed(2) + " L";

    return "₹" + amount.toLocaleString("en-IN");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return entities[character];
    });
}

function loadAreas() {
    if (areaSelect) areaSelect.innerHTML = '<option value="">All Areas</option>';
    if (postAreaSelect) postAreaSelect.innerHTML = '<option value="">Select Area</option>';

    areas.forEach(area => {
        const areaName = `${area.areaName} - ${area.wardNumber || "Ward not specified"}`;

        if (areaSelect) {
            const option = document.createElement("option");
            option.value = area.id;
            option.textContent = areaName;
            areaSelect.appendChild(option);
        }

        if (postAreaSelect) {
            const option = document.createElement("option");
            option.value = area.id;
            option.textContent = areaName;
            postAreaSelect.appendChild(option);
        }
    });
}

function createPropertyCard(property, isFeatured = false) {
    const area = property.area || {};
    const title = escapeHTML(property.title);
    const imageUrl = escapeHTML(property.imageUrl || "https://placehold.co/600x400?text=Property");
    const areaName = escapeHTML(area.areaName || "Location not specified");
    const ward = escapeHTML(area.wardNumber || "");
    const listingType = escapeHTML(property.listingType || "For Sale");
    const propertyType = escapeHTML(property.propertyType || "Property");

    return `
        <div class="col-md-6 col-lg-4">
            <div class="property-card">
                <div class="ad-image-wrapper">
                    <img src="${imageUrl}" alt="${title}" loading="lazy"
                        onerror="this.src='https://placehold.co/600x400?text=Property'">

                    ${isFeatured ? '<span class="ad-badge featured-badge"><i class="bi bi-star-fill me-1"></i>Featured</span>' : ''}

                    <span class="ad-badge">${listingType}</span>
                </div>

                <div class="ad-details">
                    <h5>${title}</h5>

                    <p class="text-muted">
                        <i class="bi bi-geo-alt"></i>
                        ${areaName} ${ward ? " | " + ward : ""}
                    </p>

                    <h4 class="ad-price">${formatPrice(property.price)}</h4>

                    <div class="d-flex justify-content-between flex-wrap gap-2">
                        <span>
                            <i class="bi bi-house"></i>
                            ${property.bedrooms ? property.bedrooms + " BHK" : propertyType}
                        </span>

                        <span>
                            <i class="bi bi-rulers"></i>
                            ${property.areaSqft || 0} Sq.ft
                        </span>
                    </div>

                    <div class="ad-footer">
                        <button class="view-details" onclick="viewProperty(${Number(property.id)})">
                            View Details
                            <i class="bi bi-arrow-right ms-2"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
}

function displayProperties(list) {
    if (!adsContainer) return;

    if (list.length === 0) {
        adsContainer.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="bi bi-house-x display-4 text-muted"></i>
                <h4 class="mt-3">No Properties Found</h4>
                <p class="text-muted">Try another search or filter.</p>
            </div>`;
        return;
    }

    adsContainer.innerHTML = list.map(property =>
        createPropertyCard(property, false)
    ).join("");
}

function displayFeaturedProperties(list) {
    if (!featuredContainer) return;

    if (list.length === 0) {
        featuredContainer.innerHTML = `
            <div class="col-12 text-center py-4">
                <p class="text-muted">No featured properties available right now.</p>
            </div>`;
        return;
    }

    featuredContainer.innerHTML = list.map(property =>
        createPropertyCard(property, true)
    ).join("");
}

function filterProperties() {
    const searchText = searchInput ? searchInput.value.toLowerCase().trim() : "";
    const selectedType = propertyTypeSelect ? propertyTypeSelect.value.toLowerCase() : "";
    const selectedArea = areaSelect ? areaSelect.value : "";

    const filtered = properties.filter(property => {
        const area = property.area || {};
        const title = (property.title || "").toLowerCase();
        const type = (property.propertyType || "").toLowerCase();
        const areaName = (area.areaName || "").toLowerCase();
        const ward = String(area.wardNumber || "").toLowerCase();

        const matchesSearch =
            title.includes(searchText) ||
            type.includes(searchText) ||
            areaName.includes(searchText) ||
            ward.includes(searchText);

        const matchesType =
            !selectedType ||
            type === selectedType ||
            (selectedType === "house" && type === "independent house");

        const matchesArea = !selectedArea || String(area.id) === selectedArea;

        return matchesSearch && matchesType && matchesArea;
    });

    displayProperties(filtered);
}

function selectPropertyType(type) {
    if (propertyTypeSelect) propertyTypeSelect.value = type;
    if (searchInput) searchInput.value = "";
    if (areaSelect) areaSelect.value = "";
    filterProperties();

    document.getElementById("properties")?.scrollIntoView({ behavior: "smooth" });
}

function viewProperty(id) {
    if (!id || !Number.isFinite(Number(id))) return;

    window.location.href = `property.html?id=${encodeURIComponent(id)}`;
}

function showPropertyModal(property) {
    const area = property.area || {};
    const title = escapeHTML(property.title);
    const imageUrl = escapeHTML(property.imageUrl || "https://placehold.co/900x500?text=Property");
    const description = escapeHTML(property.description || "No description available.");
    const areaName = escapeHTML(area.areaName || "Not specified");
    const ward = escapeHTML(area.wardNumber || "Not specified");
    const city = escapeHTML(area.city || "Not specified");
    const propertyType = escapeHTML(property.propertyType || "Not specified");
    const listingType = escapeHTML(property.listingType || "Not specified");
    const bedrooms = property.bedrooms || "N/A";
    const areaSqft = property.areaSqft || "N/A";

    const content = document.getElementById("propertyDetailsContent");
    if (!content) return;

    content.innerHTML = `
        <div class="property-detail-container">
            <img src="${imageUrl}" class="property-detail-image" alt="${title}"
                onerror="this.src='https://placehold.co/900x500?text=Property'">

            ${property.featured ? '<span class="badge bg-warning text-dark mt-3"><i class="bi bi-star-fill me-1"></i>Featured Property</span>' : ''}

            <span class="badge bg-success mt-3">${listingType}</span>

            <h3 class="property-detail-title">${title}</h3>
            <h3 class="property-detail-price">${formatPrice(property.price)}</h3>

            <p class="text-muted">
                <i class="bi bi-geo-alt-fill"></i>
                ${areaName}, ${ward}, ${city}
            </p>

            <hr>

            <h5 class="mb-3">Property Information</h5>

            <div class="property-detail-info">
                <div><small>Property Type</small><strong>${propertyType}</strong></div>
                <div><small>Listing Type</small><strong>${listingType}</strong></div>
                <div><small>Bedrooms</small><strong>${bedrooms}</strong></div>
                <div><small>Built-up Area</small><strong>${areaSqft} Sq.ft</strong></div>
                <div><small>Area</small><strong>${areaName}</strong></div>
                <div><small>Ward</small><strong>${ward}</strong></div>
            </div>

            <hr>

            <h5 class="mb-3">Description</h5>
            <p class="property-detail-description">${description}</p>
        </div>`;

    const modalElement = document.getElementById("propertyDetailsModal");

    if (modalElement && window.bootstrap) {
        bootstrap.Modal.getOrCreateInstance(modalElement).show();
    }
}

async function loadProperties() {
    if (adsContainer) {
        adsContainer.innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="spinner-border text-primary"></div>
                <p class="mt-3">Loading properties...</p>
            </div>`;
    }

    try {
        const response = await fetch(`${API_URL}/properties`);
        if (!response.ok) throw new Error("Unable to load properties");

        properties = await response.json();
        displayProperties(properties);
    } catch (error) {
        console.error("Property API Error:", error);

        if (adsContainer) {
            adsContainer.innerHTML = `
                <div class="col-12 text-center py-5">
                    <h4>Unable to Load Properties</h4>
                    <p>Please check the backend connection.</p>
                </div>`;
        }
    }
}

async function loadFeaturedProperties() {
    if (!featuredContainer) return;

    featuredContainer.innerHTML = `
        <div class="col-12 text-center py-4">
            <div class="spinner-border text-primary"></div>
            <p class="mt-3">Loading featured properties...</p>
        </div>`;

    try {
        const response = await fetch(`${API_URL}/properties/featured`);
        if (!response.ok) throw new Error("Unable to load featured properties");

        featuredProperties = await response.json();
        displayFeaturedProperties(featuredProperties);
    } catch (error) {
        console.error("Featured Properties API Error:", error);

        featuredContainer.innerHTML = `
            <div class="col-12 text-center py-4">
                <p class="text-muted">Unable to load featured properties.</p>
            </div>`;
    }
}

async function loadAreaData() {
    try {
        const response = await fetch(`${API_URL}/areas`);
        if (!response.ok) throw new Error("Unable to load areas");

        areas = await response.json();
        loadAreas();
    } catch (error) {
        console.error("Area API Error:", error);
    }
}

async function submitProperty(event) {
    event.preventDefault();
    if (!propertyForm) return;

    const title = document.getElementById("propertyTitle").value.trim();
    const description = document.getElementById("propertyDescription").value.trim();
    const propertyType = document.getElementById("postPropertyType").value;
    const listingType = document.getElementById("listingType").value;
    const price = Number(document.getElementById("propertyPrice").value);
    const bedroomsValue = document.getElementById("bedrooms").value;
    const areaSqftValue = document.getElementById("areaSqft").value;
    const areaId = postAreaSelect ? postAreaSelect.value : "";
    const imageUrl = document.getElementById("imageUrl").value.trim();

    if (!title || !propertyType || !listingType || price <= 0 || !areaId) {
        formMessage.innerHTML = `
            <div class="alert alert-danger">
                Please fill all required fields correctly.
            </div>`;
        return;
    }

    const propertyData = {
        title,
        description,
        propertyType,
        price,
        listingType,
        bedrooms: bedroomsValue ? Number(bedroomsValue) : null,
        areaSqft: areaSqftValue ? Number(areaSqftValue) : null,
        imageUrl: imageUrl || null,
        area: { id: Number(areaId) },
        status: "ACTIVE"
    };

    try {
        submitPropertyBtn.disabled = true;
        submitPropertyBtn.innerHTML = `
            <span class="spinner-border spinner-border-sm me-2"></span>
            Submitting...`;

        formMessage.innerHTML = "";

        const response = await fetch(`${API_URL}/properties`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(propertyData)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || "Unable to submit property");
        }

        await response.json();

        formMessage.innerHTML = `
            <div class="alert alert-success">
                <i class="bi bi-check-circle-fill me-2"></i>
                Property advertisement submitted successfully!
            </div>`;

        propertyForm.reset();

        await loadProperties();
        await loadFeaturedProperties();

        document.getElementById("properties").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        console.error("Property Submission Error:", error);

        formMessage.innerHTML = `
            <div class="alert alert-danger">
                Property submission failed. Please check the backend and try again.
            </div>`;
    } finally {
        submitPropertyBtn.disabled = false;
        submitPropertyBtn.innerHTML = `
            <i class="bi bi-cloud-upload me-2"></i>
            Submit Property Advertisement`;
    }
}

if (searchInput) searchInput.addEventListener("input", filterProperties);
if (propertyTypeSelect) propertyTypeSelect.addEventListener("change", filterProperties);
if (areaSelect) areaSelect.addEventListener("change", filterProperties);
if (searchBtn) searchBtn.addEventListener("click", filterProperties);

if (showAllBtn) {
    showAllBtn.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        if (propertyTypeSelect) propertyTypeSelect.value = "";
        if (areaSelect) areaSelect.value = "";
        displayProperties(properties);
    });
}

if (propertyForm) propertyForm.addEventListener("submit", submitProperty);

window.viewProperty = viewProperty;
window.selectPropertyType = selectPropertyType;
window.showPropertyModal = showPropertyModal;

document.addEventListener("DOMContentLoaded", async () => {
    const yearElement = document.getElementById("currentYear");
    if (yearElement) yearElement.textContent = new Date().getFullYear();

    await loadAreaData();

    await Promise.all([
        loadProperties(),
        loadFeaturedProperties()
    ]);
});